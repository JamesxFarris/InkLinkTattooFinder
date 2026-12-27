import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { auditLog } from "@/lib/audit";
import { approveClaim } from "@/lib/approvals";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const claimId = parseInt(id);

  try {
    const { status, adminNotes } = await request.json();

    if (!status || !["approved", "denied"].includes(status)) {
      return NextResponse.json(
        { error: "Status must be 'approved' or 'denied'" },
        { status: 400 }
      );
    }

    const claim = await prisma.claim.findUnique({
      where: { id: claimId },
    });
    if (!claim) {
      return NextResponse.json(
        { error: "Claim not found" },
        { status: 404 }
      );
    }

    if (status === "approved") {
      const granted = await approveClaim(claimId, {
        reviewerId: parseInt(session.user.id),
        adminNotes,
      });
      if (!granted) {
        return NextResponse.json(
          { error: "This listing already belongs to someone else. Revoke their ownership first." },
          { status: 409 }
        );
      }
      return NextResponse.json({ id: claimId, status: "approved" });
    } else {
      // Deny: update claim + clear listing owner if this claim had set it
      const [updatedClaim] = await prisma.$transaction([
        prisma.claim.update({
          where: { id: claimId },
          data: {
            status: "denied",
            adminNotes: adminNotes || null,
            reviewedAt: new Date(),
          },
        }),
        // Only if this claimant is the owner: denying a rival must not evict them
        prisma.listing.updateMany({
          where: { id: claim.listingId, ownerId: claim.userId },
          data: { ownerId: null, featured: false },
        }),
      ]);
      await auditLog({
        userId: parseInt(session.user.id),
        action: "claim.deny",
        targetType: "claim",
        targetId: claimId,
        details: { listingId: claim.listingId, claimUserId: claim.userId },
      });
      return NextResponse.json(updatedClaim);
    }
  } catch {
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const claimId = parseInt(id);
  const isAdmin = session.user.role === "admin";

  const claim = await prisma.claim.findUnique({
    where: { id: claimId },
  });

  if (!claim) {
    return NextResponse.json({ error: "Claim not found" }, { status: 404 });
  }

  // Admins can delete any claim; users can only delete their own pending claims
  if (!isAdmin) {
    if (claim.userId !== parseInt(session.user.id)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (claim.status !== "pending") {
      return NextResponse.json(
        { error: "Only pending claims can be withdrawn" },
        { status: 400 }
      );
    }
  }

  // If claim was approved, clear the listing's ownerId
  if (claim.status === "approved") {
    await prisma.$transaction([
      prisma.claim.delete({ where: { id: claimId } }),
      prisma.listing.updateMany({
        where: { id: claim.listingId, ownerId: claim.userId },
        data: { ownerId: null, featured: false },
      }),
    ]);
  } else {
    await prisma.claim.delete({ where: { id: claimId } });
  }

  return NextResponse.json({ success: true });
}
