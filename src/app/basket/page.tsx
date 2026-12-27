"use client";

import Image from "next/image";
import Link from "next/link";
import { useBasket } from "@/components/BasketProvider";
import { basketItemKey, basketVariantLabel } from "@/lib/basket";
import { getProduct, getCurrentPrice, getPreEventPrice } from "@/lib/products";

import { MARKET_CRASH_ACTIVE } from "@/lib/market-event";

export default function BasketPage() {
  const { items, updateQty, removeItem, clear } = useBasket();

  const total = items.reduce((sum, item) => {
    const p = getProduct(item.productId);
    if (!p) return sum;
    return sum + getCurrentPrice(p) * item.quantity;
  }, 0);

  const normalTotal = items.reduce((sum, item) => {const product = getProduct(item.productId); return sum + (product ? getPreEventPrice(product) * item.quantity : 0);}, 0);

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-4xl font-marker">Basket</h1>
        <button onClick={clear} className="text-sm opacity-60 hover:opacity-100">Clear</button>
      </div>

      {items.length === 0 ? (
        <p className="opacity-60">Empty. Go find a dip.</p>
      ) : (
        <div className="space-y-4 max-w-2xl">
          {items.map((item) => {
            const p = getProduct(item.productId);
            if (!p) return null;
            const price = getCurrentPrice(p);
            return (
              <div key={basketItemKey(item)} className="flex items-center gap-4 p-4 terminal-bg rough-border">
                <div className="relative w-16 h-16 flex-shrink-0 rounded-md p-[1.5px] bg-white">
                  <div className="w-full h-full rounded-[5px] overflow-hidden r2r-product-backlight">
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
                  <div className="text-sm opacity-70">{basketVariantLabel(item)}</div>
                </div>
                <div className="flex items-center gap-4">
                  <input
                    type="number"
                    aria-label={`Quantity for ${p.name} (${basketVariantLabel(item)})`}
                    min="1"
                    value={item.quantity}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 1;
                      updateQty(item, Math.max(1, val));
                    }}
                    className="w-16 bg-black/70 border border-white/20 rounded px-2 py-1 text-center focus:outline-none focus:border-green-400/50"
                  />
                  <div className="text-green-400 font-bold w-20 text-right">${(price * item.quantity).toFixed(2)}</div>
                  <button type="button" aria-label={`Remove ${p.name} (${basketVariantLabel(item)})`} onClick={() => removeItem(item)} className="text-red-400">✕</button>
                </div>
              </div>
            );
          })}
          {MARKET_CRASH_ACTIVE && <div className="crash-checkout-savings"><span>Market Crash demo savings</span><strong>−${(normalTotal-total).toFixed(2)}</strong></div>}
          <div className="flex justify-between text-2xl font-bold mt-8">
            <span>Total</span>
            <span className="text-green-400">${total.toFixed(2)}</span>
          </div>
          <Link href="/checkout" className="block w-full mt-4 rough-border py-4 text-center text-xl font-marker hover:bg-green-500/20">
            Continue to checkout
          </Link>
          <p className="text-xs opacity-50 text-center mt-2">Payments mocked for prototype</p>
        </div>
      )}
    </div>
  );
}
