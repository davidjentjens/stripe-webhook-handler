import Stripe from "stripe";

// Server-side Stripe client. Never import this into a client component.
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "", {
  typescript: true,
});
