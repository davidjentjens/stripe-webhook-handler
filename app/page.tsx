import { Cart } from "@/components/Cart";
import { ProductGrid } from "@/components/ProductGrid";

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black font-sans">
      <header className="border-b border-black/10 dark:border-white/15">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <span className="text-xl font-semibold tracking-tight">✨ Glow</span>
          <span className="text-xs text-neutral-500">
            Stripe webhook practice store
          </span>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
        <section>
          <h1 className="text-2xl font-semibold mb-1">Shop</h1>
          <p className="text-sm text-neutral-500 mb-6">
            Add items and check out with Stripe.
          </p>
          <ProductGrid />
        </section>
        <Cart />
      </main>
    </div>
  );
}
