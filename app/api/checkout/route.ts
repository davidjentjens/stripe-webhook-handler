import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { productById } from "@/lib/products";

type IncomingItem = { id: string; quantity: number };

// THE SETTING: starts a Stripe Checkout Session for the cart and records a
// "pending" Order. The webhook (THE SUBJECT) later flips that order to "paid".
export async function POST(request: Request) {
  const { items } = (await request.json()) as { items: IncomingItem[] };

  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  }

  // Build line items from the trusted server-side catalog, never from prices
  // sent by the client.
  const lineItems = items.map((item) => {
    const product = productById(item.id);
    if (!product) {
      throw new Error(`Unknown product: ${item.id}`);
    }
    return {
      quantity: item.quantity,
      price_data: {
        currency: "usd",
        unit_amount: product.price,
        product_data: { name: product.name },
      },
    };
  });

  const amountTotal = items.reduce((sum, item) => {
    const product = productById(item.id);
    return sum + (product ? product.price * item.quantity : 0);
  }, 0);

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: lineItems,
    success_url: `${baseUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${baseUrl}/cancel`,
  });

  await prisma.order.create({
    data: {
      stripeSessionId: session.id,
      amountTotal,
      currency: "usd",
      status: "pending",
    },
  });

  return NextResponse.json({ url: session.url });
}
