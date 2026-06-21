// THE SETTING: a tiny hard-coded product catalog. Prices are in cents.
export type Product = {
  id: string;
  name: string;
  description: string;
  price: number; // cents
  emoji: string;
};

export const products: Product[] = [
  {
    id: "prod_serum",
    name: "Vitamin C Serum",
    description: "Brightening daily serum with 15% vitamin C.",
    price: 2800,
    emoji: "🧴",
  },
  {
    id: "prod_cleanser",
    name: "Gentle Cleanser",
    description: "Sulfate-free foaming face wash for all skin types.",
    price: 1800,
    emoji: "🧼",
  },
  {
    id: "prod_moisturizer",
    name: "Daily Moisturizer",
    description: "Lightweight hydration with hyaluronic acid.",
    price: 2400,
    emoji: "💧",
  },
  {
    id: "prod_sunscreen",
    name: "Mineral Sunscreen SPF 50",
    description: "Broad-spectrum, no white cast.",
    price: 2200,
    emoji: "☀️",
  },
  {
    id: "prod_mask",
    name: "Clay Mask",
    description: "Detoxifying weekly treatment.",
    price: 2000,
    emoji: "🪨",
  },
  {
    id: "prod_lipbalm",
    name: "Hydrating Lip Balm",
    description: "Overnight repair with shea butter.",
    price: 900,
    emoji: "💋",
  },
];

export const productById = (id: string) => products.find((p) => p.id === id);

export const formatPrice = (cents: number, currency = "usd") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100);
