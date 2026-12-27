import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { trackLimiter } from "@/lib/rate-limit";
import { getClientIp, isBot } from "@/lib/request";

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

  // Fire-and-forget. Raw SQL so a view doesn't change updatedAt, which the
  // sitemap reports to Google as the date the page last changed.
  prisma.$executeRaw`UPDATE "Listing" SET "viewCount" = "viewCount" + 1 WHERE id = ${listingId}`.catch(() => {});

  return NextResponse.json({ ok: true });
}
