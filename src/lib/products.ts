import { productImages, type ProductImage } from "./product-images";
import { applyCrashDiscount, CRASH_DISCOUNT_PERCENT, MARKET_CRASH_ACTIVE } from "./market-event";

export type Product = {
  id: string;
  name: string;
  type: "hoodie" | "tshirt" | "hat" | "case" | "toy";
  basePrice: number;
  stock: number;
  sold: number;
  colors: { name: string; hex: string }[];
  sizes?: string[];
  image: string;
  images: ProductImage[];
  description: string;
  category: "new" | "best-price" | "best-sellers";
};

export const products: Product[] = [
  {
    id: "diamond-hat",
    name: "Diamond Hands Hat",
    type: "hat",
    basePrice: 29.99,
    stock: 50,
    sold: 12,
    colors: [
      { name: "Black", hex: "#111" },
      { name: "Green", hex: "#00ff88" },
      { name: "Red", hex: "#ff3355" },
    ],
    image: productImages["diamond-hat"][0].src,
    images: productImages["diamond-hat"],
    description: "Hold through the dip. Rough embroidered diamond hands.",
    category: "best-sellers",
  },
  {
    id: "r2r-hoodie",
    name: "R2R Chart Hoodie",
    type: "hoodie",
    basePrice: 59.99,
    stock: 40,
    sold: 8,
    colors: [
      { name: "Black", hex: "#111" },
      { name: "Washed Black", hex: "#222" },
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    image: productImages["r2r-hoodie"][0].src,
    images: productImages["r2r-hoodie"],
    description: "Heavy blend with the rising chart printed roughly on the back.",
    category: "new",
  },
  {
    id: "r2r-tee",
    name: "Rugs2Riches Tee",
    type: "tshirt",
    basePrice: 34.99,
    stock: 80,
    sold: 25,
    colors: [
      { name: "Black", hex: "#111" },
      { name: "White", hex: "#eee" },
      { name: "Green", hex: "#00ff88" },
    ],
    sizes: ["S", "M", "L", "XL"],
    image: productImages["r2r-tee"][0].src,
    images: productImages["r2r-tee"],
    description: "Garment dyed tee. Front R logo, back chart.",
    category: "best-price",
  },
  {
    id: "rug-hat",
    name: "Rug Hat",
    type: "hat",
    basePrice: 24.99,
    stock: 30,
    sold: 5,
    colors: [
      { name: "Natural", hex: "#c4a574" },
      { name: "Black", hex: "#111" },
    ],
    image: productImages["rug-hat"][0].src,
    images: productImages["rug-hat"],
    description: "From rugs to riches. Textured weave feel.",
    category: "new",
  },
  {
    id: "iphone-case",
    name: "Chart iPhone Case",
    type: "case",
    basePrice: 19.99,
    stock: 100,
    sold: 40,
    colors: [
      { name: "Clear", hex: "#ffffff" },
      { name: "Black", hex: "#111" },
    ],
    image: productImages["iphone-case"][0].src,
    images: productImages["iphone-case"],
    description: "Protect your bag while the chart goes up. iPhone 17 and 18 series only.",
    category: "best-sellers",
  },
  {
    id: "coin-toy",
    name: "Coin Stress Toy",
    type: "toy",
    basePrice: 9.99,
    stock: 200,
    sold: 60,
    colors: [
      { name: "Gold", hex: "#ffd700" },
      { name: "Green", hex: "#00ff88" },
    ],
    image: productImages["coin-toy"][0].src,
    images: productImages["coin-toy"],
    description: "Squeeze the volatility out.",
    category: "best-price",
  },
];

export function getPreEventPrice(product: Product): number {
  const soldRatio = Math.min(product.sold / product.stock, 1);
  const increase = soldRatio * 0.1;
  return Math.round(product.basePrice * (1 + increase) * 100) / 100;
}

export function getCurrentPrice(product: Product): number {
  return applyCrashDiscount(getPreEventPrice(product));
}

export function getProduct(id: string) {
  return products.find((p) => p.id === id);
}

// Shared illustrative market movements for the ticker and Discover page.
const illustrativeMarketMoves: Record<string, number> = {
  "diamond-hat": 8.42,
  "r2r-hoodie": -5.18,
  "r2r-tee": 3.64,
  "rug-hat": -2.31,
  "iphone-case": 6.12,
  "coin-toy": -8.76,
};

// In crash mode the displayed percentage is the event change, not a 24h trade statistic.
export const marketMoves: Record<string, number> = MARKET_CRASH_ACTIVE
  ? Object.fromEntries(products.map((product) => [product.id, -CRASH_DISCOUNT_PERCENT]))
  : illustrativeMarketMoves;
