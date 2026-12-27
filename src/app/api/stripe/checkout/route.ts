import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // The price always comes from our own settings, never from the browser
  const body = await req.json().catch(() => ({}));
  const priceId =
    body.yearly === false
      ? process.env.STRIPE_PRICE_MONTHLY
      : process.env.STRIPE_PRICE_YEARLY;
  if (!priceId) {
    return NextResponse.json({ error: "Checkout isn't available right now." }, { status: 503 });
  }

  const userId = parseInt(session.user.id);
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, stripeCustomerId: true, stripeSubscriptionId: true },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (user.stripeSubscriptionId) {
    return NextResponse.json(
      { error: "You already have a subscription. Use Manage Subscription to change it." },
      { status: 409 }
    );
  }

  // Look up or create Stripe Customer
  let customerId = user.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      metadata: { userId: String(userId) },
    });
    customerId = customer.id;
    await prisma.user.update({
      where: { id: userId },
      data: { stripeCustomerId: customerId },
    });
  }

  const checkoutSession = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    subscription_data: {
      metadata: { userId: String(userId) },
    },
    success_url: `${process.env.AUTH_URL}/dashboard/upgrade?success=true`,
    cancel_url: `${process.env.AUTH_URL}/dashboard/upgrade?canceled=true`,
  });

  return NextResponse.json({ url: checkoutSession.url });
}
