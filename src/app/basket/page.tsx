"use client";

import Link from "next/link";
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
              <div key={`${item.productId}-${item.color}`} className="flex items-center justify-between p-4 terminal-bg rough-border">
                <div>
                  <div className="font-bold">{p.name}</div>
                  <div className="text-sm opacity-70">{item.color}</div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <button onClick={() => updateQty(item.productId, item.color, item.quantity - 1)} className="rough-border px-2">-</button>
                    <span>{item.quantity}</span>
                    <button onClick={() => updateQty(item.productId, item.color, item.quantity + 1)} className="rough-border px-2">+</button>
                  </div>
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
