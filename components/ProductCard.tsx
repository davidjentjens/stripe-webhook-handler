"use client";

import { formatPrice, type Product } from "@/lib/products";
import { addItem } from "@/store/cartSlice";
import { useAppDispatch } from "@/store/hooks";

export function ProductCard({ product }: { product: Product }) {
  const dispatch = useAppDispatch();

  return (
    <div className="flex flex-col rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-neutral-900 p-5 shadow-sm">
      <div className="text-5xl mb-4" aria-hidden>
        {product.emoji}
      </div>
      <h3 className="font-semibold text-lg">{product.name}</h3>
      <p className="text-sm text-neutral-500 mt-1 flex-1">
        {product.description}
      </p>
      <div className="mt-4 flex items-center justify-between">
        <span className="font-mono font-semibold">
          {formatPrice(product.price)}
        </span>
        <button
          onClick={() =>
            dispatch(
              addItem({
                id: product.id,
                name: product.name,
                price: product.price,
                emoji: product.emoji,
              }),
            )
          }
          className="rounded-full bg-foreground text-background px-4 py-2 text-sm font-medium hover:opacity-90 transition cursor-pointer"
        >
          Add to cart
        </button>
      </div>
    </div>
  );
}
