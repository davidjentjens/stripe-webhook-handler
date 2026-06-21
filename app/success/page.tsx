import Link from "next/link";

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id } = await searchParams;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-zinc-50 dark:bg-black px-6 text-center">
      <div className="text-6xl">✅</div>
      <h1 className="text-2xl font-semibold">Payment successful</h1>
      <p className="text-sm text-neutral-500 max-w-md">
        Thanks for your order. Stripe will send a webhook to our server, which
        marks the order as paid — exactly once, even if the event is delivered
        multiple times.
      </p>
      {session_id && (
        <code className="text-xs text-neutral-400 break-all">{session_id}</code>
      )}
      <Link
        href="/"
        className="mt-2 rounded-full bg-foreground text-background px-5 py-2.5 text-sm font-medium"
      >
        Back to shop
      </Link>
    </div>
  );
}
