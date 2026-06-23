"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/products";
import {
  addItem,
  decrementItem,
  removeItem,
  clearCart,
} from "@/store/cartSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

export function Cart() {
  const dispatch = useAppDispatch();
  const items = useAppSelector((s) => s.cart.items);
  const [loading, setLoading] = useState(false);

  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  async function handleCheckout() {
    setLoading(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ id: i.id, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        alert(data.error ?? "Checkout failed. Did you set STRIPE_SECRET_KEY?");
      }
    } catch {
      alert("Checkout failed. Is the Stripe key configured?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <aside className="rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-neutral-900 p-5 shadow-sm sticky top-6 h-fit">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-lg">Cart</h2>
        {items.length > 0 && (
          <button
            onClick={() => dispatch(clearCart())}
            className="text-xs text-neutral-500 hover:underline"
          >
            Clear
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-neutral-500">Your cart is empty.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3">
              <span className="text-2xl" aria-hidden>
                {item.emoji}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{item.name}</p>
                <p className="text-xs text-neutral-500 font-mono">
                  {formatPrice(item.price)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => dispatch(decrementItem(item.id))}
                  className="w-6 h-6 rounded-full border border-black/15 dark:border-white/20 leading-none cursor-pointer"
                  aria-label={`Decrease ${item.name}`}
                >
                  −
                </button>
                <span className="w-5 text-center text-sm">{item.quantity}</span>
                <button
                  onClick={() =>
                    dispatch(
                      addItem({
                        id: item.id,
                        name: item.name,
                        price: item.price,
                        emoji: item.emoji,
                      }),
                    )
                  }
                  className="w-6 h-6 rounded-full border border-black/15 dark:border-white/20 leading-none cursor-pointer"
                  aria-label={`Increase ${item.name}`}
                >
                  +
                </button>
                <button
                  onClick={() => dispatch(removeItem(item.id))}
                  className="ml-1 text-neutral-400 hover:text-red-500"
                  aria-label={`Remove ${item.name}`}
                >
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="border-t border-black/10 dark:border-white/15 mt-4 pt-4 flex items-center justify-between">
        <span className="text-sm text-neutral-500">Total</span>
        <span className="font-mono font-semibold">{formatPrice(total)}</span>
      </div>

      <button
        onClick={handleCheckout}
        disabled={items.length === 0 || loading}
        className="mt-4 w-full rounded-full bg-foreground text-background py-2.5 text-sm font-medium hover:opacity-90 transition disabled:opacity-40 cursor-pointer"
      >
        {loading ? "Redirecting…" : "Checkout"}
      </button>
    </aside>
  );
}
