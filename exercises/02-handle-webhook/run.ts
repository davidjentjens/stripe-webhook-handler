/**
 * Standalone runner for exercise 2.
 * Run:  npx tsx exercises/02-handle-webhook/run.ts
 *
 * Prints the context after each call so you can eyeball idempotency, order
 * status transitions, and enqueued jobs. It does not assert for you.
 */

import {
  handleStripeWebhook,
  type Context,
  type StripeEvent,
} from "./handleStripeWebhook";

function freshContext(): Context {
  return {
    orders: [
      { id: "order_1", email: "a@b.com", status: "pending" },
      { id: "order_2", email: "c@d.com", status: "pending" },
    ],
    webhookEvents: [],
    jobs: [],
  };
}

const completed: StripeEvent = {
  id: "evt_completed_1",
  type: "checkout.session.completed",
  data: { metadata: { orderId: "order_1" } },
};

const failed: StripeEvent = {
  id: "evt_failed_1",
  type: "payment_intent.payment_failed",
  data: { metadata: { orderId: "order_2" } },
};

const unknown: StripeEvent = {
  id: "evt_unknown_1",
  type: "customer.created",
  data: {},
};

async function run(label: string, events: StripeEvent[]) {
  const ctx = freshContext();
  for (const e of events) {
    await handleStripeWebhook(e, ctx);
  }
  console.log(`\n=== ${label} ===`);
  console.dir(ctx, { depth: null });
}

async function main() {
  await run("completed once", [completed]);
  await run("completed TWICE (idempotency)", [completed, completed]);
  await run("payment failed", [failed]);
  await run("unknown event", [unknown]);
  await run("mixed sequence", [completed, completed, failed, unknown]);
}

main();
