/**
 * Exercise 2 — handleStripeWebhook(event, context)
 * ------------------------------------------------
 * The event is already received + verified by the API route. Your job:
 *
 *  1. Record the event id so the same webhook isn't processed twice.
 *  2. If already processed, return without duplicating work.
 *  3. "checkout.session.completed":
 *       - find the order via event.data.metadata.orderId
 *       - set status "paid"
 *       - enqueue sendConfirmationEmail job
 *       - enqueue sendMetaCapiEvent job
 *  4. "payment_intent.payment_failed":
 *       - set order status "failed"
 *  5. Unknown events: record the event, touch no orders, enqueue no jobs.
 *
 * Focus: correctness, idempotency, readable code, production reasoning.
 *
 * >>> YOU implement handleStripeWebhook below. <<<
 */

export type OrderStatus = "pending" | "paid" | "failed";

export type Order = {
  id: string;
  email: string;
  status: OrderStatus;
};

export type Job = {
  type: "sendConfirmationEmail" | "sendMetaCapiEvent";
  payload: {
    orderId: string;
  };
};

export type StripeEvent = {
  id: string;
  type: string;
  data: {
    metadata?: {
      orderId?: string;
    };
  };
};

export type Context = {
  orders: Order[];
  webhookEvents: string[];
  jobs: Job[];
};

export async function handleStripeWebhook(event: StripeEvent, context: Context) {
  // Implement your solution here

  // Idempotency check. NOTE: this in-memory check-then-push has a race in
  // production: two duplicate deliveries can both pass `includes` before
  // either records the id. The real fix is a UNIQUE constraint on the event
  // id + doing the record and the order update in ONE transaction, so the
  // duplicate insert throws (P2002) and rolls back the side effect.
  if (context.webhookEvents.includes(event.id)) {
    return; // Already processed -> ack and do nothing.
  }

  // Record the event id to prevent duplicate processing.
  context.webhookEvents.push(event.id);

  const orderId = event.data.metadata?.orderId;
  if (!orderId) {
    return; // No orderId in metadata, nothing to do.
  }

  // NOTE: marking the event processed even when the order is missing is fine
  // for unknown/irrelevant events, but for an expected event like
  // checkout.session.completed a missing order may mean the webhook beat the
  // order's DB commit (a race). In production I'd distinguish that case and
  // return a non-2xx so Stripe RETRIES, rather than swallowing it.
  const order = context.orders.find((o) => o.id === orderId);
  if (!order) {
    return; // Order not found, nothing to do.
  }

  switch (event.type) {
    case "checkout.session.completed":
      order.status = "paid";
      // Fast-ack pattern: enqueue side effects instead of awaiting them inline
      // so we can return 2xx to Stripe quickly. Idempotent workers drain the
      // queue with their own retries/backoff. Email + tracking don't belong in
      // the webhook's critical path.
      context.jobs.push({ type: "sendConfirmationEmail", payload: { orderId } });
      context.jobs.push({ type: "sendMetaCapiEvent", payload: { orderId } });
      break;

    case "payment_intent.payment_failed":
      order.status = "failed";
      break;

    default:
      // Unknown event type, do nothing
      break;
  }

  // The function is async, but no asynchronous operations are needed in this implementation.
}
