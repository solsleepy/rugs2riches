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
      className="flex items-center gap-3 p-2.5 hover:bg-white/5 rounded transition-all relative"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="relative w-12 h-12 flex-shrink-0">
        <Image
          src={product.image}
          alt={product.name}
          width={48}
          height={48}
          className="object-contain w-full h-full"
          unoptimized
        />
        {hovered && (
          <div className="absolute z-50 left-0 top-1/2 -translate-y-1/2 w-40 h-40 pointer-events-none">
            <Image
              src={product.image}
              alt={product.name}
              width={160}
              height={160}
              className="object-contain w-full h-full drop-shadow-2xl"
              unoptimized
            />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <Link href={`/product/${product.id}`} className="font-bold text-sm truncate block hover:text-green-400">
          {product.name}
        </Link>
        <div className="flex items-center gap-1 mt-0.5">
          {product.colors.slice(0, 4).map((c) => (
            <div
              key={c.name}
              className="w-3 h-3 rounded-full border border-white/40 cursor-pointer"
              style={{ background: c.hex }}
              onMouseEnter={() => setColorHover(c.name)}
              onMouseLeave={() => setColorHover(null)}
            />
          ))}
          {colorHover && <span className="text-[10px] ml-1 opacity-70">{colorHover}</span>}
        </div>
      </div>
      <div className="text-right text-xs">
        <div className="font-bold text-green-400">${price.toFixed(2)}</div>
        <div className="opacity-50">{remaining}</div>
      </div>
      <button
        onClick={() => addItem(product.id, product.colors[0].name)}
        className="ml-1 px-2 py-1 text-[10px] rough-border hover:bg-green-500/20"
      >
        Buy
      </button>
      <div className="absolute bottom-0 left-2 right-2 paint-divider" />
    </div>
  );
}

function Column({ title, items }: { title: string; items: Product[] }) {
  const [typeFilter, setTypeFilter] = useState("all");
  const [colorFilter, setColorFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  const filtered = items.filter((p) => {
    if (typeFilter !== "all" && p.type !== typeFilter) return false;
    if (colorFilter !== "all" && !p.colors.some((c) => c.name.toLowerCase().includes(colorFilter))) return false;
    return true;
  });

  return (
    <div className="flex flex-col min-w-[300px] flex-1 h-[calc(100vh-7rem)] terminal-bg rough-border overflow-hidden relative">
      <div className="flex items-center justify-between px-3 py-2 sticky top-0 bg-zinc-900/90 z-10">
        <h2 className="text-lg font-marker text-green-400">{title}</h2>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="text-xs px-2 py-1 rough-border hover:bg-white/10"
        >
          Filters
        </button>
      </div>
      <div className="paint-divider mx-2" />

      {showFilters && (
        <div className="absolute z-30 top-12 left-2 w-72 bg-zinc-900 rough-border p-4 shadow-2xl">
          <div className="flex justify-between items-center mb-3">
            <span className="font-marker">Filters</span>
            <button onClick={() => setShowFilters(false)} className="text-sm">✕</button>
          </div>
          <div className="space-y-3 text-sm">
            <div>
              <label className="block mb-1 opacity-70">Type</label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full bg-black/60 border border-white/20 rounded px-2 py-1"
              >
                <option value="all">All</option>
                <option value="hoodie">Hoodie</option>
                <option value="tshirt">Tee</option>
                <option value="hat">Hat</option>
                <option value="case">Case</option>
                <option value="toy">Toy</option>
              </select>
            </div>
            <div>
              <label className="block mb-1 opacity-70">Color</label>
              <select
                value={colorFilter}
                onChange={(e) => setColorFilter(e.target.value)}
                className="w-full bg-black/60 border border-white/20 rounded px-2 py-1"
              >
                <option value="all">All</option>
                <option value="black">Black</option>
                <option value="green">Green</option>
                <option value="red">Red</option>
                <option value="white">White</option>
              </select>
            </div>
            <button
              onClick={() => setShowFilters(false)}
              className="w-full mt-2 rough-border py-1.5 text-green-400 hover:bg-green-500/20"
            >
              Apply
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="p-4 text-center text-sm opacity-50">No items match filters</div>
        ) : (
          filtered.map((p) => <ProductRow key={p.id} product={p} />)
        )}
      </div>
    </div>
  );
}

export default function ShopPage() {
  const newCol = products.filter((p) => p.category === "new");
  const bestPrice = products.filter((p) => p.category === "best-price");
  const bestSellers = products.filter((p) => p.category === "best-sellers");

  return (
    <div className="min-h-screen flex flex-col">
      <header className="flex items-center justify-between px-6 py-3">
        <Link href="/" className="text-2xl font-marker hover:text-green-400">
          Rugs2Riches
        </Link>
        <Link href="/basket" className="rough-border px-4 py-1.5 text-sm hover:bg-white/10">
          Basket
        </Link>
      </header>
      <div className="paint-divider mx-6" />

      <div className="flex-1 flex gap-4 p-3 md:p-4 overflow-x-auto w-full max-w-[1600px] mx-auto">
        <Column title="New Collection" items={newCol} />
        <Column title="Best Price" items={bestPrice} />
        <Column title="Best Sellers" items={bestSellers} />
      </div>
    </div>
  );
}
