import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  const listing = await prisma.listing.findUnique({
    where: { slug },
    select: {
      googleRating: true,
      ownerId: true,
    },
  });

  if (!listing || !listing.ownerId) {
    return new NextResponse("Not found", { status: 404 });
  }

  const font = 'font-family="Georgia, serif"';
  const second = listing.googleRating
    ? `${listing.googleRating.toFixed(1)} ★ on Google`
    : "Tattoo shop directory";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="52" viewBox="0 0 240 52" role="img" aria-label="Find us on InkLink">
  <rect x="1" y="1" width="238" height="50" rx="6" fill="#F3E3C8" stroke="#1c1917" stroke-width="2"/>
  <text x="120" y="23" ${font} font-size="16" font-weight="700" fill="#1c1917" text-anchor="middle">Find us on InkLink</text>
  <text x="120" y="41" ${font} font-size="12" fill="#44403c" text-anchor="middle">${second}</text>
</svg>`;

  return new NextResponse(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
