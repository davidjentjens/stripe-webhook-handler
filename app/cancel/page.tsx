import Link from "next/link";

export default function CancelPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-zinc-50 dark:bg-black px-6 text-center">
      <div className="text-6xl">🛒</div>
      <h1 className="text-2xl font-semibold">Checkout canceled</h1>
      <p className="text-sm text-neutral-500 max-w-md">
        No charge was made. Your cart is still here.
      </p>
      <Link
        href="/"
        className="mt-2 rounded-full bg-foreground text-background px-5 py-2.5 text-sm font-medium"
      >
        Back to shop
      </Link>
    </div>
  );
}
