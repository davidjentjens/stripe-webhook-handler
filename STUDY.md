# Stripe Webhook Handler — Key Concepts (Interview Cheat Sheet)

Concise recall doc. If you can re-derive everything here from a blank file, you're ready.

---

## 1. The webhook flow (end to end)

1. Stripe sends a `POST` to your endpoint for an event (`checkout.session.completed`, `payment_intent.succeeded`, ...).
2. **Verify** it's really from Stripe (signature check).
3. **Check idempotency** — have I already processed this event id?
4. **Do the work exactly once** (e.g. mark order paid) + record the event id, **atomically**.
5. Return **`2xx` fast** so Stripe doesn't retry.

Key model facts:
- Stripe delivers **at least once** → duplicates happen → handler MUST be idempotent.
- Every event has a unique immutable `id` (`evt_...`). That's your idempotency key.
- Stripe retries on any non-`2xx` and on timeouts (with backoff).

---

## 2. Signature verification

```ts
const sig = request.headers.get("stripe-signature")!;
const body = await request.text(); // RAW body — never .json()
const event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
```

- **Why verify?** The URL is public — anyone can POST to it. The signature proves the
  request came from someone who holds the shared webhook secret (`whsec_...`), i.e. Stripe.
- **The `Stripe-Signature` header** = `t=<timestamp>,v1=<signature>`.
- **Signed payload** = the string `` `${timestamp}.${rawBody}` `` (timestamp + "." + raw body).
- **Algorithm** = HMAC-SHA256 with the webhook secret.
  - *SHA-256*: one-way hash, any input → fixed 256-bit fingerprint.
  - *HMAC*: mixes the secret into the hash → output proves **integrity** (not tampered) +
    **authenticity** (made by someone holding the secret). Can't forge without the secret.
- **Replay protection**: `constructEvent` enforces a default **300s tolerance** on `t`.
  Too old → throws.
- **RAW body gotcha (the #1 Next.js trap)**: HMAC is over exact bytes. If you `.json()` and
  re-serialize, key order / whitespace / encoding can change → different hash → verification
  fails. In an App Router Route Handler use `await request.text()`.
- **Constant-time compare**: Stripe does this internally. A normal `===` short-circuits on the
  first wrong byte, leaking timing info an attacker could use to recover the signature
  byte-by-byte. Constant-time always compares all bytes.

---

## 3. Idempotency (the heart of it)

Pattern: on arrival, check if event `id` was already processed → if yes, return 200 and do
nothing → if no, **do the work AND record the id in one atomic transaction**, then return 200.

```ts
await prisma.$transaction([
  prisma.order.update({ where: { stripeSessionId: session.id }, data: { status: "paid" } }),
  prisma.processedEvent.create({ data: { eventId: event.id } }),
]);
```

- The `ProcessedEvent` table records handled event ids. `eventId` is the **primary key**
  (inherently unique + indexed).
- **The race condition**: two copies of the same event arrive together; both pass a naive
  "SELECT — have I seen this?" check; both proceed → double-processing.
- **The fix**: a **UNIQUE constraint** on the event id + do the side effect and the id-record
  in the **same transaction**. The duplicate insert throws (`P2002`) → catch it → treat as
  already processed → return 200.

### Why the transaction matters (atomicity = all-or-nothing)

On a duplicate, the `processedEvent.create` throws `P2002` → the whole transaction `ROLLBACK`s
→ the `order.update` is undone too, **even though it's listed first**. Proof: after resending a
duplicate, `Order.updatedAt` stays frozen at the original timestamp.

> "Recording the event id and doing the side effect happen in one transaction, so a duplicate's
> unique-constraint violation rolls back the side effect too. I can't double-process, and I
> can't record without doing the work."

**What breaks without the transaction (two separate awaits):**
- *update first, then create*: on a dup, `order.update` commits on its own → side effect
  re-fires → THEN create throws. Re-processed. Guard fired too late.
- *create succeeds, process crashes before recording*: order is `paid` but no `ProcessedEvent`
  row → never returned 200 → Stripe retries → re-processed. No concurrency needed.
- *multi-instance*: two fresh concurrent deliveries — unique constraint is the backstop (one
  wins, one gets `P2002`) ONLY because the transaction rolls back the loser's `order.update`.

---

## 4. Fast acknowledgement

- Return `2xx` quickly. If the real work is slow (e.g. 10s), **acknowledge first, process out of
  band** (queue / background worker).
- **Tradeoff**: once you've `200`'d, Stripe won't retry — you now own delivery. Need an
  idempotent worker + your own retries / backoff / dead-letter queue.

---

## 5. Failure semantics — status codes

| Situation | Code | Why |
|---|---|---|
| Missing / invalid / unverifiable signature | **400** | Client error — bad/malicious request, don't retry. |
| Verified event but DB momentarily down (non-`P2002` throw) | **500** | My fault, transient → Stripe retries with backoff. |
| Duplicate event (`P2002`) | **200** | Already handled — stop retrying. |
| Event type with no handler | **200** | Nothing to do — don't waste retries. |

One-liner: **4xx = your fault, don't retry; 5xx = my fault, please retry; 2xx = handled, stop.**

---

## 6. Stack notes (this project)

- **Next.js (App Router)**: webhook at `app/api/webhooks/stripe/route.ts`. Folder path = URL.
- **Prisma 7**: driver adapters mandatory (`@prisma/adapter-pg`). After schema/provider changes
  run `npx prisma generate`. `migrate dev` = create+apply+regenerate; `migrate deploy` = apply
  only (prod).
- **Postgres in Docker** (not SQLite — SQLite serializes writes and would hide the race).
- **Test idempotency**: `stripe events resend evt_...` resends the SAME id (duplicate path);
  `stripe trigger ...` mints a NEW id (happy path).

---

## 7. Checkpoint questions (answer cold)

1. Why can't I trust an incoming POST is from Stripe, and how do I establish trust?
2. Why must I use the raw body for signature verification, and what breaks if I don't?
3. Same `checkout.session.completed` delivered twice — what does my handler do each time?
4. Two duplicates within the same millisecond — why might naive SELECT-then-INSERT fail, and
   what makes it safe?
5. DB write succeeds but the process crashes before returning 200 — what does Stripe do, and is
   the system still correct?
6. When do I deliberately return non-`2xx`, and what does it buy me?
7. I need 10s of work for an event — what's the problem and how do I handle it?
