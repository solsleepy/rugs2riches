"use client";

import Link from "next/link";
import Image from "next/image";
import { useBasket } from "@/components/BasketProvider";
import { getProduct, getCurrentPrice } from "@/lib/products";

export default function BasketPage() {
  const { items, updateQty, removeItem, clear } = useBasket();

  const total = items.reduce((sum, item) => {
    const p = getProduct(item.productId);
    if (!p) return sum;
    return sum + getCurrentPrice(p) * item.quantity;
  }, 0);

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="flex items-center justify-between mb-8">
        <Link href="/shop" className="text-3xl font-marker hover:text-green-400">← Shop</Link>
        <button onClick={clear} className="text-sm opacity-60 hover:opacity-100">Clear</button>
      </div>
      <h1 className="text-4xl font-marker mb-6">Basket</h1>

      {items.length === 0 ? (
        <p className="opacity-60">Empty. Go find a dip.</p>
      ) : (
        <div className="space-y-4 max-w-2xl">
          {items.map((item) => {
            const p = getProduct(item.productId);
            if (!p) return null;
            const price = getCurrentPrice(p);
            return (
              <div key={`${item.productId}-${item.color}`} className="flex items-center gap-4 p-4 terminal-bg rough-border">
                <div className="relative w-16 h-16 flex-shrink-0 rounded-md p-[1.5px] bg-white">
                  <div className="w-full h-full bg-black rounded-[5px] overflow-hidden">
                    <Image
                      src={p.image}
                      alt={p.name}
                      width={64}
                      height={64}
                      className="object-contain w-full h-full"
                      unoptimized
                    />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold truncate">{p.name}</div>
                  <div className="text-sm opacity-70">{item.color}</div>
                </div>
                <div className="flex items-center gap-4">
                  <input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 1;
                      updateQty(item.productId, item.color, Math.max(1, val));
                    }}
                    className="w-16 bg-black/70 border border-white/20 rounded px-2 py-1 text-center focus:outline-none focus:border-green-400/50"
                  />
                  <div className="text-green-400 font-bold w-20 text-right">${(price * item.quantity).toFixed(2)}</div>
                  <button onClick={() => removeItem(item.productId, item.color)} className="text-red-400">✕</button>
                </div>
              </div>
            );
          })}
          <div className="flex justify-between text-2xl font-bold mt-8">
            <span>Total</span>
            <span className="text-green-400">${total.toFixed(2)}</span>
          </div>
          <button className="w-full mt-4 rough-border py-4 text-xl font-marker hover:bg-green-500/20">
            Mock Checkout
          </button>
          <p className="text-xs opacity-50 text-center mt-2">Payments mocked for prototype</p>
        </div>
      )}
    </div>
  );
}
