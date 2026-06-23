import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { Prisma } from "@prisma/client";
import Stripe from "stripe";

export async function POST(request: Request) {
    // First we must verify the webhook signature to ensure the request is from Stripe. The
    // Stripe library will throw an error if the signature is invalid.
    const sig = request.headers.get("stripe-signature") ?? "";
    const body = await request.text();

    let event: Stripe.Event;

    try {
        event = stripe.webhooks.constructEvent(
            body,
            sig,
            process.env.STRIPE_WEBHOOK_SECRET ?? "",
        );
    } catch (err) {
        console.error("Error verifying Stripe webhook signature:", err);
        return new Response(null, { status: 400 });
    }

    try {
        // Handle the event
        switch (event.type) {
            case "checkout.session.completed":
                const session = event.data.object;
                await prisma.$transaction([
                    prisma.order.update({
                        where: { stripeSessionId: session.id },
                        data: { status: "paid" },
                    }),
                    prisma.processedEvent.create({
                        data: { eventId: event.id },
                    }),
                ])
                break;
            default:
                console.log(`Unhandled event type ${event.type}`);
        }

        return new Response(null, { status: 200 });
    } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
            // This error occurs if the event has already been processed (duplicate event).
            console.warn("Duplicate Stripe event:", err.meta?.target);
            return new Response(null, { status: 200 });
        }

        console.error("Error processing Stripe webhook event:", err);
        return new Response(null, { status: 500 });
    }

}