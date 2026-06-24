# Interview Prep & Outcome Report — Stripe Webhook / Michael Todd Beauty (via Revelo)

_Prepared 2026-06-24. Handoff document — written so another assistant can pick up context._

## Summary

David prepared for, and completed, a live technical coding interview for a **Full-Stack
Engineer (Funnel-Focused)** role at **Michael Todd Beauty (MTB)**, sourced through **Revelo**.
The interview was the **Coderbyte challenge** stage (live-pair, ~1 hour, with a Revelo
interviewer — likely a front-end person). It centered on building a **production-style,
idempotent Stripe webhook handler in Next.js** and explaining the reasoning aloud. By David's
account it went well, and a Hiring Manager round likely remains.

## What David practiced (the prep)

The prep was run as deliberate, Socratic practice (teacher-not-autocomplete) with the explicit
constraint that David had to be able to reproduce everything cold, with no AI, under time
pressure. Coverage:

- **Webhook flow end-to-end** — receive → verify signature → idempotency check → do work once →
  fast-ack `2xx`.
- **Signature verification** — raw body via `request.text()` (never `.json()`), `Stripe-Signature`
  header (`t=<timestamp>,v1=<signature>`), HMAC-SHA256 over `` `${timestamp}.${rawBody}` ``, the
  300s replay tolerance, and constant-time comparison (defends against timing attacks). David also
  got an HMAC/SHA-256 primer he'd asked for.
- **Idempotency (the core)** — at-least-once delivery → duplicates happen; unique event id
  (`evt_...`) as the idempotency key; the SELECT-then-INSERT race; the robust fix = **UNIQUE
  constraint + recording the id and the side-effect in ONE transaction**, so a duplicate insert
  throws (`P2002`) and the transaction rolls back. David proved this live: resending a duplicate
  event left the DB unchanged (`Order.updatedAt` frozen) — the atomic-rollback proof.
- **Status-code semantics** — 4xx = client/permanent (don't retry), 5xx = transient/server fault
  (Stripe retries with backoff), 2xx = handled or safely ignorable (stop).
- **Fast-ack + async** — acknowledge quickly, push slow side effects (email, server-side tracking)
  to a job queue with idempotent workers; once you 200, you own delivery/retries.

The prep built a realistic sandbox (Next.js App Router, Prisma 7 + Postgres-in-Docker, Redux
cart, Stripe Checkout) as scenery, plus two focused exercises mirroring MTB's stack:

1. **`createCheckout(input)`** — input validation, create a `pending` order, simulated payment
   URL. David implemented it cleanly and delivered a full production talk-track (service/route/
   data layering, Zod for validation, transactions, Stripe Checkout Session vs Payment Intent,
   duplicate-order prevention, error→status mapping, logging/monitoring, security like trusting
   the server-side catalog over client prices, transactional outbox for non-DB side effects,
   idempotency keys).
2. **`handleStripeWebhook(event, context)`** — idempotent in-memory handler: record event id,
   skip duplicates, `paid`/`failed` transitions, enqueue jobs (`sendConfirmationEmail`,
   `sendMetaCapiEvent`), store-only for unknown events. Implemented correctly; annotated with the
   race/UNIQUE-constraint caveat, a missing-order-should-retry nuance, and the fast-ack rationale.

## How the interview went

- Task: build a near end-to-end Stripe webhook processor and narrate the thought process.
- The code was **not run** — the interviewer explicitly said he didn't want to run it; it was a
  large implementation. David finished with **~7 minutes to spare**.
- Positive signals: the interviewer repeatedly said "excellent" / "very good" during the build
  and had **no questions at the end**.
- David covered **idempotency deeply and unprompted**, explained real-world differences, the
  **400s**, and the **at-least-once delivery** model.
- Minor gap: he did not explicitly state the **500 → Stripe-retries** case (there was no sample
  response for it). The coaching note: next time, volunteer 5xx/retry as a deliberate **control
  mechanism** even unprompted.
- One friction point: mid-interview David wanted help with trivial boilerplate (a header parser
  and an XOR constant-time loop) to save time; the prep rules had been set to refuse writing any
  signature-verification code, so he looked it up elsewhere. Lesson captured: the "don't write"
  rule should carve out trivial, already-understood plumbing from the conceptual core.

## The role (for context)

- **Full-Stack Engineer, Funnel-Focused** on MTB's custom **"Funnel OS"** platform.
- **~70% front-end**: Next.js + TypeScript + **Tailwind**, building pixel-perfect, fast landing
  pages, advertorials, quiz funnels (dynamic routing, personalized offers), A/B / multivariate
  variants, and post-purchase upsell sequences — shipping fast against live ad spend.
- **~30% backend/infra**: custom **Stripe + PayPal** checkout, order sync & **webhook handling**,
  server-side tracking pipeline (Facebook/Meta CAPI, TikTok, Google, etc.), **Inngest** background
  jobs (retry logic, async processing), **Neon/PostgreSQL**, Vercel, Cloudflare, GrowthBook,
  Klaviyo, Mixpanel, monitoring via New Relic/Checkly.
- The webhook exercise mapped almost 1:1 onto this stack (Inngest = the job-enqueue pattern;
  `sendMetaCapiEvent` = the Facebook server-side tracking pipeline).
- Requirements: 3+ yrs Next.js/TS, strong Tailwind without a designer, eCommerce/DTC funnel
  experience, comfort with webhooks + async jobs + PostgreSQL, strong communication with
  non-technical marketers. EST 4-hour overlap. Full-time, long-term.
- Hiring process: Revelo Cultural Interview → **Coderbyte Challenge (done)** → Hiring Manager
  Interview.

## Recommended next steps

1. **Follow up with Agni (Revelo recruiter)** in a few days if it's quiet; await feedback routed
   from the interviewer to MTB.
2. **Shift prep to front-end / funnel work** — this is the higher-leverage area for this role:
   - Tailwind pixel-perfect speed (rebuild a design from a screenshot, fast).
   - Next.js App Router **quiz-funnel dynamic routing** and personalized offer paths.
   - A/B / multivariate **variant patterns** (and a nodding familiarity with **GrowthBook**).
   - Light familiarity with their named tools: **Inngest, GrowthBook, Klaviyo, Northbeam,
     Mixpanel, Vercel edge middleware, Cloudflare Images**.
3. **Keep the webhook material warm** but don't over-invest — it's the smaller 30% and David is
   already strong on it.

## Strengths demonstrated / things to reinforce

- **Strengths:** idempotency reasoning (race + unique-constraint + atomic transaction), live
  narration, production trade-off awareness, security instinct (trust server catalog not client),
  good time management (finished early), clean validation.
- **Reinforce:** proactively stating the **5xx → retry** control point; and (for this role) the
  front-end funnel skills above.
