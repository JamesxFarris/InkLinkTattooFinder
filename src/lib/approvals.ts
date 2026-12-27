import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "./db";
import { auditLog } from "./audit";
import { notifyAdmin, sendClaimApprovedEmail, getBaseUrl } from "./email";
import { enrichListingFromGoogle } from "./google-places";
import { notifyIndexNow, listingChangedUrls } from "./indexnow";
import { getUserPlanInfo } from "./premium";
import { listingUrl } from "./utils";

/**
 * Automatic approval of new listings and ownership claims.
 *
 * Anything from an account with a confirmed email goes through unless it trips
 * one of the checks below. What is held stays "pending" for an admin, with the
 * reason in the audit log. Claims snapshot the page first, so revoking
 * ownership puts it back the way it was.
 */

const MAX_LISTINGS_PER_DAY = 5;
const MAX_CLAIMS_PER_DAY = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

export const NEEDS_EMAIL = "email not confirmed";

export type ApprovalResult = { approved: true } | { approved: false; reason: string };

const held = (reason: string): ApprovalResult => ({ approved: false, reason });

/** Fields a new owner can change, saved so that a bad claim can be undone. */
const SNAPSHOT_FIELDS = {
  name: true, description: true, type: true, phone: true, email: true, website: true,
  facebookUrl: true, instagramUrl: true, address: true, zipCode: true, cityId: true,
  stateId: true, hourlyRateMin: true, hourlyRateMax: true, acceptsWalkIns: true,
  piercingServices: true, tattooRemoval: true, hours: true, photos: true, artists: true,
  services: true, ctaLabel: true, ctaUrl: true,
} satisfies Prisma.ListingSelect;

const JSON_FIELDS = ["hours", "photos", "artists", "services"] as const;

const LISTING_URL_SELECT = {
  slug: true,
  city: { select: { name: true, slug: true, state: { select: { slug: true } } } },
} satisfies Prisma.ListingSelect;

/** Refresh the cached pages a listing appears on. */
export function revalidateListing(listing: {
  slug: string;
  city: { slug: string; state: { slug: string } };
}) {
  const state = `/tattoo-shops/${listing.city.state.slug}`;
  try {
    revalidatePath(state);
    revalidatePath(`${state}/${listing.city.slug}`);
    revalidatePath(`${state}/${listing.city.slug}/${listing.slug}`);
  } catch {
    // Not allowed while a page is rendering (email confirmation). Those pages
    // refresh on their own within the hour.
  }
}

const digits = (value: string | null) => (value ?? "").replace(/\D/g, "").slice(-10);
const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

function looksLikeSpam(name: string, description: string | null): boolean {
  const links = `${name} ${description ?? ""}`.match(/https?:\/\/|www\.|<a\s|\[url/gi) ?? [];
  return (
    /https?:|www\.|[<>]/i.test(name) ||
    links.length > 1 ||
    /\b(casino|viagra|cialis|payday loan|escort|crypto|forex|betting|backlink)/i.test(
      `${name} ${description ?? ""}`
    )
  );
}

/** Publish a listing. Used by both the automatic path and the admin button. */
export async function publishListing(id: number, reviewerId: number | null) {
  const current = await prisma.listing.findUnique({ where: { id }, select: { ownerId: true } });
  const premium = current?.ownerId ? (await getUserPlanInfo(current.ownerId)).isPremium : false;
  const listing = await prisma.listing.update({
    where: { id },
    data: { status: "active", ...(premium ? { featured: true } : {}) },
    select: {
      id: true,
      name: true,
      googlePlaceId: true,
      state: { select: { abbreviation: true } },
      ...LISTING_URL_SELECT,
    },
  });
  await auditLog({
    userId: reviewerId,
    action: reviewerId ? "listing.approve" : "listing.autoApprove",
    targetType: "listing",
    targetId: id,
  });
  if (!listing.googlePlaceId) {
    enrichListingFromGoogle(listing.id, listing.name, listing.city.name, listing.state.abbreviation);
  }
  notifyIndexNow(listingChangedUrls(listing));
  revalidateListing(listing);
  return listing;
}

export async function tryAutoApproveListing(id: number): Promise<ApprovalResult> {
  const listing = await prisma.listing.findUnique({
    where: { id },
    include: { owner: { select: { id: true, email: true, emailVerifiedAt: true } } },
  });
  if (!listing || listing.status !== "pending") return held("not pending");
  if (!listing.owner) return held("no owner account");
  if (!listing.owner.emailVerifiedAt) return held(NEEDS_EMAIL);

  let reason: string | null = null;
  if (looksLikeSpam(listing.name, listing.description)) {
    reason = "looks like spam";
  } else {
    const neighbours = await prisma.listing.findMany({
      where: { cityId: listing.cityId, status: "active", id: { not: id } },
      select: { name: true, phone: true },
    });
    const name = normalize(listing.name);
    const phone = digits(listing.phone);
    const twin = neighbours.find(
      (n) => (name && normalize(n.name) === name) || (phone.length === 10 && digits(n.phone) === phone)
    );
    if (twin) {
      reason = `possible duplicate of "${twin.name}"`;
    } else {
      const recent = await prisma.listing.count({
        where: {
          ownerId: listing.owner.id,
          status: "active",
          createdAt: { gt: new Date(Date.now() - DAY_MS) },
        },
      });
      if (recent >= MAX_LISTINGS_PER_DAY) reason = "too many new listings today";
    }
  }

  if (reason) {
    await auditLog({ action: "listing.held", targetType: "listing", targetId: id, details: { reason } });
    return held(reason);
  }

  await publishListing(id, null);
  return { approved: true };
}

const FREE_MAIL = /^(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|icloud|me|mac|aol|proton|protonmail|gmx|mail|comcast|att|verizon|sbcglobal)\./;

/** How strongly the claimant's email ties them to the shop. Recorded, not required. */
function claimEvidence(
  userEmail: string,
  listing: { email: string | null; website: string | null }
): "email matches listing" | "email matches website" | "none" {
  const email = userEmail.toLowerCase();
  if (listing.email && listing.email.trim().toLowerCase() === email) return "email matches listing";
  const domain = email.split("@")[1] ?? "";
  if (listing.website && domain && !FREE_MAIL.test(domain)) {
    try {
      const site = /^https?:/i.test(listing.website) ? listing.website : `https://${listing.website}`;
      if (new URL(site).hostname.toLowerCase().replace(/^www\./, "") === domain) {
        return "email matches website";
      }
    } catch {
      // unusable website value
    }
  }
  return "none";
}

/** Give a claimant ownership. Returns false if someone else owns the listing. */
export async function approveClaim(
  claimId: number,
  opts: { reviewerId: number | null; adminNotes?: string | null; evidence?: string }
): Promise<boolean> {
  const claim = await prisma.claim.findUnique({
    where: { id: claimId },
    include: {
      user: { select: { email: true, name: true } },
      listing: {
        select: {
          ...SNAPSHOT_FIELDS,
          ...LISTING_URL_SELECT,
          categories: { select: { categoryId: true } },
        },
      },
    },
  });
  if (!claim) return false;

  const { isPremium } = await getUserPlanInfo(claim.userId);
  const granted = await prisma.$transaction(async (tx) => {
    // The ownerId condition makes two simultaneous claims safe: only one wins.
    const { count } = await tx.listing.updateMany({
      where: { id: claim.listingId, OR: [{ ownerId: null }, { ownerId: claim.userId }] },
      data: { ownerId: claim.userId, ...(isPremium ? { featured: true } : {}) },
    });
    if (count === 0) return false;
    await tx.claim.update({
      where: { id: claimId },
      data: { status: "approved", adminNotes: opts.adminNotes || null, reviewedAt: new Date() },
    });
    return true;
  });
  if (!granted) return false;

  const { slug, city, categories, ...before } = claim.listing;
  await auditLog({
    userId: opts.reviewerId,
    action: opts.reviewerId ? "claim.approve" : "claim.autoApprove",
    targetType: "claim",
    targetId: claimId,
    details: {
      listingId: claim.listingId,
      claimUserId: claim.userId,
      evidence: opts.evidence ?? "admin review",
      before,
      categoryIds: categories.map((c) => c.categoryId),
    },
  });
  notifyIndexNow(listingChangedUrls({ slug, city }));
  revalidateListing({ slug, city });
  sendClaimApprovedEmail({
    userEmail: claim.user.email,
    userName: claim.user.name,
    listingName: claim.listing.name,
    listingSlug: slug,
    listingId: claim.listingId,
    editUrl: `${getBaseUrl()}/dashboard/listings/${claim.listingId}/edit`,
    pageUrl: `${getBaseUrl()}${listingUrl({ slug, city })}`,
  }).catch(() => {});
  return true;
}

export async function tryAutoApproveClaim(id: number): Promise<ApprovalResult> {
  const claim = await prisma.claim.findUnique({
    where: { id },
    include: {
      user: { select: { email: true, name: true, emailVerifiedAt: true } },
      listing: { select: { name: true, email: true, website: true, status: true, ownerId: true } },
    },
  });
  if (!claim || claim.status !== "pending") return held("not pending");
  if (!claim.user.emailVerifiedAt) return held(NEEDS_EMAIL);

  const evidence = claimEvidence(claim.user.email, claim.listing);
  let reason: string | null = null;
  if (claim.listing.status !== "active") {
    reason = "listing is not live";
  } else if (claim.listing.ownerId) {
    reason = "listing already has an owner";
  } else if (evidence === "none") {
    // A matching email settles it. Without one, hold contested or bulk claims.
    const [rivals, recent] = await Promise.all([
      prisma.claim.count({
        where: { listingId: claim.listingId, id: { not: id }, status: { in: ["pending", "denied"] } },
      }),
      prisma.claim.count({
        where: {
          userId: claim.userId,
          status: "approved",
          reviewedAt: { gt: new Date(Date.now() - DAY_MS) },
        },
      }),
    ]);
    if (rivals > 0) reason = "someone else has also claimed this listing";
    else if (recent >= MAX_CLAIMS_PER_DAY) reason = "too many claims today";
  }

  if (!reason && !(await approveClaim(id, { reviewerId: null, evidence }))) {
    reason = "listing already has an owner";
  }
  if (reason) {
    await auditLog({ action: "claim.held", targetType: "claim", targetId: id, details: { reason } });
    return held(reason);
  }

  notifyAdmin(
    `Claim approved automatically: ${claim.listing.name}`,
    `Shop: ${claim.listing.name}\nOwner: ${claim.user.name} (${claim.user.email})\nProof: ${evidence}\n\nNothing to do. If this looks wrong, open the listing in the admin panel and choose Revoke Ownership. That also restores the page to how it was before the claim:\n${getBaseUrl()}/dashboard/admin?status=active&q=${encodeURIComponent(claim.listing.name)}`
  );
  return { approved: true };
}

/** Re-check everything a user has waiting, e.g. once they confirm their email. */
export async function runPendingApprovals(userId?: number): Promise<{ approved: number; held: number }> {
  const [listings, claims] = await Promise.all([
    prisma.listing.findMany({
      where: { status: "pending", ...(userId ? { ownerId: userId } : {}) },
      select: { id: true },
      orderBy: { id: "asc" },
    }),
    prisma.claim.findMany({
      where: { status: "pending", ...(userId ? { userId } : {}) },
      select: { id: true },
      orderBy: { id: "asc" },
    }),
  ]);
  let approved = 0;
  for (const { id } of listings) if ((await tryAutoApproveListing(id)).approved) approved++;
  for (const { id } of claims) if ((await tryAutoApproveClaim(id)).approved) approved++;
  return { approved, held: listings.length + claims.length - approved };
}

/** Take a listing back from its owner and undo the edits made since the claim. */
export async function revokeListingOwnership(listingId: number) {
  const claim = await prisma.claim.findFirst({
    where: { listingId, status: "approved" },
    orderBy: { reviewedAt: "desc" },
    select: { id: true },
  });
  const log = claim
    ? await prisma.auditLog.findFirst({
        where: {
          targetType: "claim",
          targetId: claim.id,
          action: { in: ["claim.autoApprove", "claim.approve"] },
        },
        orderBy: { id: "desc" },
        select: { details: true },
      })
    : null;
  const details = log?.details as {
    before?: Record<string, unknown>;
    categoryIds?: number[];
  } | null;
  const before = details?.before;
  const categoryIds = details?.categoryIds;

  // If the owner hid the page themselves, bring it back. A page an admin
  // rejected stays rejected.
  const lastStatusChange = await prisma.auditLog.findFirst({
    where: {
      targetType: "listing",
      targetId: listingId,
      action: { in: ["listing.remove", "listing.reject"] },
    },
    orderBy: { id: "desc" },
    select: { action: true },
  });
  const hiddenByOwner = before && lastStatusChange?.action === "listing.remove";

  const restore: Record<string, unknown> = {};
  if (before) {
    for (const key of Object.keys(SNAPSHOT_FIELDS)) if (key in before) restore[key] = before[key];
    for (const key of JSON_FIELDS) if (restore[key] === null) restore[key] = Prisma.JsonNull;
  }

  const [listing] = await prisma.$transaction([
    prisma.listing.update({
      where: { id: listingId },
      data: {
        ...restore,
        ownerId: null,
        featured: false,
        ...(hiddenByOwner ? { status: "active" } : {}),
        ...(categoryIds
          ? {
              categories: {
                deleteMany: {},
                create: categoryIds.map((categoryId) => ({ categoryId })),
              },
            }
          : {}),
      } as Prisma.ListingUncheckedUpdateInput,
      select: LISTING_URL_SELECT,
    }),
    prisma.claim.updateMany({
      where: { listingId, status: "approved" },
      data: { status: "denied", adminNotes: "Ownership revoked by admin" },
    }),
  ]);
  revalidateListing(listing);
  return { restored: Boolean(before) };
}
