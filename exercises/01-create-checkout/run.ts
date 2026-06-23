/**
 * Quick standalone runner for exercise 1.
 * Run from the project root:  npx tsx exercises/01-create-checkout/run.ts
 *
 * It throws a few inputs at createCheckout (valid + invalid) and prints the
 * outcome, so you can sanity-check your validation and happy path by hand.
 * It does NOT assert anything for you — you decide whether each result is correct.
 */

import { createCheckout, orders, type CheckoutInput } from "./createCheckout";

const cases: { label: string; input: unknown }[] = [
  { label: "valid", input: { email: "a@b.com", productId: "prod_1", quantity: 2 } },
  { label: "missing email", input: { productId: "prod_1", quantity: 1 } },
  { label: "bad email", input: { email: "not-an-email", productId: "prod_1", quantity: 1 } },
  { label: "missing productId", input: { email: "a@b.com", quantity: 1 } },
  { label: "zero quantity", input: { email: "a@b.com", productId: "prod_1", quantity: 0 } },
  { label: "negative quantity", input: { email: "a@b.com", productId: "prod_1", quantity: -3 } },
  { label: "fractional quantity", input: { email: "a@b.com", productId: "prod_1", quantity: 1.5 } },
];

async function main() {
  for (const c of cases) {
    try {
      const result = await createCheckout(c.input as CheckoutInput);
      console.log(`✅ [${c.label}] ->`, result);
    } catch (err) {
      console.log(`❌ [${c.label}] threw ->`, (err as Error).message);
    }
  }
  console.log(`\nStored orders (${orders.length}):`);
  console.dir(orders, { depth: null });
}

main();
