import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { trackLimiter } from "@/lib/rate-limit";
import { getClientIp, isBot } from "@/lib/request";

const VALID_TYPES = ["phone", "website", "instagram", "facebook", "cta"] as const;
type ClickType = (typeof VALID_TYPES)[number];

const FIELD_MAP: Record<ClickType, string> = {
  phone: "phoneClicks",
  website: "websiteClicks",
  instagram: "instagramClicks",
  facebook: "facebookClicks",
  cta: "ctaClicks",
};

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Crawlers that run JavaScript would otherwise inflate the stats shop owners see
  if (isBot(req.headers)) return NextResponse.json({ ok: true });

  const ip = getClientIp(req.headers);
  if (!trackLimiter.check(ip).success) {
    return NextResponse.json({ ok: true }); // silently drop, don't error the client
  }

  const { id } = await params;
  const listingId = parseInt(id, 10);
  if (isNaN(listingId)) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  let type: ClickType = "website";
  try {
    const body = await req.json();
    if (VALID_TYPES.includes(body.type)) {
      type = body.type;
    }
  } catch {
    // default to website
  }

  // Safe to inline: the name comes from FIELD_MAP, never from the request
  const column = Prisma.raw(`"${FIELD_MAP[type]}"`);

  // Fire-and-forget. Raw SQL so a click doesn't change updatedAt, which the
  // sitemap reports to Google as the date the page last changed.
  prisma.$executeRaw`UPDATE "Listing" SET ${column} = ${column} + 1 WHERE id = ${listingId}`.catch(() => {});

  return NextResponse.json({ ok: true });
}
