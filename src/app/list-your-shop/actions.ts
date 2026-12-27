"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { slugify } from "@/lib/utils";
import { formLimiter } from "@/lib/rate-limit";
import {
  sanitizeString,
  isValidEmail,
  isValidUrl,
  isValidPhone,
  isAllowedImageUrl,
  parseArtistsJson,
  MAX_BUSINESS_NAME,
  MAX_EMAIL,
  MAX_DESCRIPTION,
  MAX_ADDRESS,
  MAX_URL,
  MAX_PHONE,
  MAX_ZIP,
  MAX_NAME,
} from "@/lib/validation";
import { tryAutoApproveListing, NEEDS_EMAIL } from "@/lib/approvals";
import { getUserPlanInfo } from "@/lib/premium";
import { notifyAdmin } from "@/lib/email";
import { getClientIp } from "@/lib/request";

type SubmitResult = { success: boolean; message: string };

export async function submitListing(formData: FormData): Promise<SubmitResult> {
  try {
    const session = await auth();
    if (!session) {
      return { success: false, message: "You must be signed in to submit a listing." };
    }

    const headersList = await headers();
    const ip = getClientIp(headersList);
    const { success: allowed } = formLimiter.check(ip);
    if (!allowed) {
      return { success: false, message: "Too many submissions. Please try again in a minute." };
    }

    const name = sanitizeString(formData.get("name") as string | null, MAX_BUSINESS_NAME);
    const stateId = sanitizeString(formData.get("stateId") as string | null, 10);
    const cityName = sanitizeString(formData.get("cityName") as string | null, MAX_NAME);
    const address = sanitizeString(formData.get("address") as string | null, MAX_ADDRESS);
    const zipCode = sanitizeString(formData.get("zipCode") as string | null, MAX_ZIP);
    const phone = sanitizeString(formData.get("phone") as string | null, MAX_PHONE);
    const email = sanitizeString(formData.get("email") as string | null, MAX_EMAIL);
    const website = sanitizeString(formData.get("website") as string | null, MAX_URL);
    const facebookUrl = sanitizeString(formData.get("facebookUrl") as string | null, MAX_URL);
    const instagramUrl = sanitizeString(formData.get("instagramUrl") as string | null, MAX_URL);
    const description = sanitizeString(formData.get("description") as string | null, MAX_DESCRIPTION);
    const type = (formData.get("type") as string) || "shop";
    const acceptsWalkIns = formData.get("acceptsWalkIns") === "on";
    const piercingServices = formData.get("piercingServices") === "on";
    const photos = formData.getAll("photos").filter((p) => typeof p === "string" && p.length > 0) as string[];
    const artists = parseArtistsJson(formData.get("artistsJson") as string | null);

    // Validate required fields
    if (!name || !stateId || !cityName) {
      return { success: false, message: "Shop name, state, and city are required." };
    }

    if (email && !isValidEmail(email)) {
      return { success: false, message: "Please enter a valid email address." };
    }

    if (phone && !isValidPhone(phone)) {
      return { success: false, message: "Please enter a valid phone number." };
    }

    if (website && !isValidUrl(website)) {
      return { success: false, message: "Please enter a valid website URL (must start with http:// or https://)." };
    }

    if (facebookUrl && !isValidUrl(facebookUrl)) {
      return { success: false, message: "Please enter a valid Facebook URL." };
    }

    if (instagramUrl && !isValidUrl(instagramUrl)) {
      return { success: false, message: "Please enter a valid Instagram URL." };
    }

    if (photos.some((p) => !isAllowedImageUrl(p))) {
      return { success: false, message: "One or more photo URLs are invalid. Please re-upload your photos." };
    }

    const { photoLimit } = await getUserPlanInfo(parseInt(session.user.id));
    if (photos.length > photoLimit) {
      return { success: false, message: `Your plan allows up to ${photoLimit} photos.` };
    }

    const parsedStateId = parseInt(stateId, 10);
    if (isNaN(parsedStateId)) {
      return { success: false, message: "Invalid state selection." };
    }

    // Find or create city
    const citySlug = slugify(cityName);
    let city = await prisma.city.findFirst({
      where: { slug: citySlug, stateId: parsedStateId },
    });

    if (!city) {
      city = await prisma.city.create({
        data: {
          name: cityName,
          slug: citySlug,
          stateId: parsedStateId,
        },
      });
    }

    // Server-side duplicate check (unless user already dismissed client-side warning)
    const confirmedNoDuplicate = formData.get("confirmedNoDuplicate") === "1";
    if (!confirmedNoDuplicate) {
      const similar = await prisma.listing.findMany({
        where: {
          name: { contains: name, mode: "insensitive" },
          stateId: parsedStateId,
          cityId: city.id,
        },
        select: { name: true },
        take: 5,
      });
      if (similar.length > 0) {
        const names = similar.map((s) => s.name).join(", ");
        return {
          success: false,
          message: `A similar listing may already exist: ${names}. If this is a different shop, please try again.`,
        };
      }
    }

    // Generate unique slug
    let listingSlug = slugify(name);
    const existing = await prisma.listing.findUnique({
      where: { slug: listingSlug },
    });
    if (existing) {
      listingSlug = `${listingSlug}-${Date.now()}`;
    }

    // Create listing as pending
    const newListing = await prisma.listing.create({
      data: {
        name,
        slug: listingSlug,
        description: description || null,
        type: type as "shop" | "artist" | "supplier",
        phone: phone || null,
        email: email || null,
        website: website || null,
        facebookUrl: facebookUrl || null,
        instagramUrl: instagramUrl || null,
        address: address || null,
        cityId: city.id,
        stateId: parsedStateId,
        zipCode: zipCode || null,
        acceptsWalkIns,
        piercingServices,
        photos: photos.length > 0 ? photos : Prisma.JsonNull,
        artists: artists.length > 0 ? (artists as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
        status: "pending",
        ownerId: parseInt(session.user.id),
      },
    });

    const result = await tryAutoApproveListing(newListing.id);
    if (result.approved) {
      notifyAdmin(
        `New listing is live: ${name}`,
        `Published automatically. Nothing to do.\n\nShop: ${name}\nCity: ${cityName}\nSubmitted by: ${session.user.name} (${session.user.email})\n\nManage it: https://inklinktattoofinder.com/dashboard/admin?status=active&q=${encodeURIComponent(name)}`
      );
      return { success: true, message: "Your shop is live on InkLink! Add photos and hours from your dashboard to help it stand out." };
    }
    if (result.reason === NEEDS_EMAIL) {
      return {
        success: true,
        message: "Almost there. Confirm your email address using the link we sent you, and your shop will go live automatically. You can resend the link from your dashboard.",
      };
    }

    notifyAdmin(
      `Listing needs a look: ${name}`,
      `This listing was held for review.\n\nWhy: ${result.reason}\nShop: ${name}\nCity: ${cityName}\nSubmitted by: ${session.user.name} (${session.user.email})\n\nReview it: https://inklinktattoofinder.com/dashboard/admin`
    );

    return {
      success: true,
      message: "Your shop has been submitted. We need to take a quick look before it goes live.",
    };
  } catch (error) {
    console.error("Error submitting listing:", error);
    return {
      success: false,
      message: "Something went wrong. Please try again later.",
    };
  }
}
