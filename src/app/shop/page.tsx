"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { products, getCurrentPrice, Product } from "@/lib/products";
import { useBasket } from "@/components/BasketProvider";

function ProductRow({ product }: { product: Product }) {
  const { addItem } = useBasket();
  const [hovered, setHovered] = useState(false);
  const [colorHover, setColorHover] = useState<string | null>(null);
  const price = getCurrentPrice(product);
  const remaining = product.stock - product.sold;

  return (
    <div
      className="flex items-center gap-3 p-3 hover:bg-white/5 rounded-lg transition-all relative group"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="relative w-12 h-12 flex-shrink-0">
        <Image
          src={product.image}
          alt={product.name}
          fill
          className={`object-contain transition-transform ${hovered ? "scale-150 z-10" : "scale-100"}`}
        />
      </div>
      <div className="flex-1 min-w-0">
        <Link href={`/product/${product.id}`} className="font-bold truncate block hover:text-green-400">
          {product.name}
        </Link>
        <div className="flex items-center gap-1 mt-1">
          {product.colors.map((c) => (
            <div
              key={c.name}
              className="w-4 h-4 rounded-full border border-white/50 cursor-pointer"
              style={{ background: c.hex }}
              onMouseEnter={() => setColorHover(c.name)}
              onMouseLeave={() => setColorHover(null)}
              title={c.name}
            />
          ))}
          {colorHover && (
            <span className="text-xs ml-1 opacity-80">{colorHover}</span>
          )}
        </div>
      </div>
      <div className="text-right text-sm">
        <div className="font-bold text-green-400">${price.toFixed(2)}</div>
        <div className="opacity-60">{remaining} left</div>
      </div>
      <button
        onClick={() => addItem(product.id, product.colors[0].name)}
        className="ml-2 px-3 py-1 rough-border text-xs hover:bg-green-500/20"
      >
        + Buy
      </button>
    </div>
  );
}

function Column({ title, items }: { title: string; items: Product[] }) {
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [colorFilter, setColorFilter] = useState<string>("all");

  const filtered = items.filter((p) => {
    if (typeFilter !== "all" && p.type !== typeFilter) return false;
    if (colorFilter !== "all" && !p.colors.some((c) => c.name.toLowerCase().includes(colorFilter))) return false;
    return true;
  });

  return (
    <div className="flex-1 min-w-[280px] terminal-bg rough-border p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-marker text-green-400">{title}</h2>
        <div className="flex gap-2 text-xs">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-black/50 border border-white/30 rounded px-1"
          >
            <option value="all">All types</option>
            <option value="hoodie">Hoodie</option>
            <option value="tshirt">Tee</option>
            <option value="hat">Hat</option>
            <option value="case">Case</option>
            <option value="toy">Toy</option>
          </select>
          <select
            value={colorFilter}
            onChange={(e) => setColorFilter(e.target.value)}
            className="bg-black/50 border border-white/30 rounded px-1"
          >
            <option value="all">All colors</option>
            <option value="black">Black</option>
            <option value="green">Green</option>
            <option value="red">Red</option>
            <option value="white">White</option>
          </select>
        </div>
      </div>
      <div className="space-y-1 max-h-[70vh] overflow-y-auto">
        {filtered.map((p) => (
          <ProductRow key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}

export default function ShopPage() {
  const newCol = products.filter((p) => p.category === "new");
  const bestPrice = products.filter((p) => p.category === "best-price");
  const bestSellers = products.filter((p) => p.category === "best-sellers");

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="flex items-center justify-between mb-6">
        <Link href="/" className="text-3xl font-marker hover:text-green-400">
          Rugs2Riches
        </Link>
        <Link href="/basket" className="rough-border px-4 py-2 hover:bg-white/10">
          Basket
        </Link>
      </div>
      <div className="flex flex-col lg:flex-row gap-4">
        <Column title="New Collection" items={newCol} />
        <Column title="Best Price" items={bestPrice} />
        <Column title="Best Sellers" items={bestSellers} />
      </div>
    </div>
  );
}
