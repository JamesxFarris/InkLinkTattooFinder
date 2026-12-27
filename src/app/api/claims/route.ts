import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notifyAdmin } from "@/lib/email";
import { tryAutoApproveClaim, NEEDS_EMAIL } from "@/lib/approvals";

export async function POST(request: Request) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { listingId, phone, message } = await request.json();

    if (!Number.isInteger(listingId)) {
      return NextResponse.json(
        { error: "listingId is required" },
        { status: 400 }
      );
    }

    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
    });
    if (!listing || listing.status !== "active") {
      return NextResponse.json(
        { error: "Listing not found" },
        { status: 404 }
      );
    }
    if (listing.ownerId) {
      return NextResponse.json(
        { error: "This listing already has an owner. If it's your shop, please contact us." },
        { status: 409 }
      );
    }

    const existing = await prisma.claim.findUnique({
      where: {
        userId_listingId: {
          userId: parseInt(session.user.id),
          listingId,
        },
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: "You have already submitted a claim for this listing" },
        { status: 409 }
      );
    }

    const claim = await prisma.claim.create({
      data: {
        userId: parseInt(session.user.id),
        listingId,
        phone: phone?.trim() || null,
        message: message?.trim() || null,
      },
    });

    const result = await tryAutoApproveClaim(claim.id);
    if (!result.approved && result.reason !== NEEDS_EMAIL) {
      notifyAdmin(
        `Claim needs a look: ${listing.name}`,
        `This claim was held for review.\n\nWhy: ${result.reason}\nShop: ${listing.name}\nUser: ${session.user.name} (${session.user.email})\nPhone: ${claim.phone || "N/A"}\nMessage: ${claim.message || "N/A"}\n\nReview it: https://inklinktattoofinder.com/dashboard/admin/claims`
      );
    }

    return NextResponse.json(
      {
        id: claim.id,
        status: result.approved ? "approved" : "pending",
        needsEmail: !result.approved && result.reason === NEEDS_EMAIL,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
