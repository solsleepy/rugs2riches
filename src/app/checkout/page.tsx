"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useBasket } from "@/components/BasketProvider";
import { basketItemKey, basketVariantLabel } from "@/lib/basket";
import { getProduct, getCurrentPrice, getPreEventPrice } from "@/lib/products";

import { MARKET_CRASH_ACTIVE, CRASH_DISCOUNT_PERCENT } from "@/lib/market-event";

export default function CheckoutPage() {
  const { items, clear } = useBasket();
  const [confirmation, setConfirmation] = useState<{ units: number; total: number } | null>(null);
  const rows = items.flatMap((item) => {
    const product = getProduct(item.productId);
    return product ? [{ item, product, total: getCurrentPrice(product) * item.quantity }] : [];
  });
  const units = rows.reduce((sum, row) => sum + row.item.quantity, 0);
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const normalTotal = rows.reduce((sum, row) => sum + getPreEventPrice(row.product) * row.item.quantity, 0);

  const completeDemoCheckout = () => {
    if (!units || confirmation) return;
    setConfirmation({ units, total });
    clear();
  };

  return (
    <main className="mx-auto min-h-[70vh] max-w-[1150px] px-4 py-10 md:px-8 md:py-16">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">Checkout<span className="text-green-400">.</span></h1>
          <p className="mt-2 text-sm text-zinc-400">Review your basket before completing the demo order.</p>
        </div>
        {!confirmation && <Link href="/basket" className="text-xs font-bold text-green-400 hover:text-white">Edit basket ↗</Link>}
      </div>
      {confirmation ? (
        <section className="max-w-lg border border-green-400/25 bg-[#101913] p-6 md:p-8" role="status">
          <div className="mb-3 text-2xl text-green-400">✓</div>
          <h2 className="text-2xl font-bold">Demo checkout complete</h2>
          <p className="mt-3 text-sm text-zinc-400">{confirmation.units} {confirmation.units === 1 ? "unit" : "units"} · ${confirmation.total.toFixed(2)}. No payment was taken and no order was placed.</p>
          <Link href="/shop" className="button-primary mt-6">Back to terminal <span>↗</span></Link>
        </section>
      ) : rows.length === 0 ? (
        <section className="border border-white/10 bg-[#101411] p-6">
          <h2 className="text-lg font-bold">Your basket is empty.</h2>
          <Link href="/shop" className="button-primary mt-5">Explore the terminal <span>↗</span></Link>
        </section>
      ) : (
        <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_300px]">
          <section className="min-w-0 border border-white/10 bg-[#101411]">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <h2 className="text-sm font-bold">Order items</h2><span className="font-mono text-xs text-zinc-400">{units} {units === 1 ? "UNIT" : "UNITS"}</span>
            </div>
            {rows.map(({ item, product, total: lineTotal }) => (
              <div key={basketItemKey(item)} className="flex items-center gap-4 border-b border-white/10 p-4 last:border-b-0">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded border border-white/10 r2r-product-backlight">
                  <Image src={product.image} alt={product.name} fill sizes="64px" className="object-contain p-1" unoptimized/>
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/product/${product.id}`} className="font-bold hover:text-green-400">{product.name}</Link>
                  <p className="mt-1 text-xs text-zinc-400">{basketVariantLabel(item)} · {item.quantity} × ${getCurrentPrice(product).toFixed(2)}</p>
                </div>
                <b className="shrink-0 font-mono text-sm text-green-400">${lineTotal.toFixed(2)}</b>
              </div>
            ))}
          </section>
          <section className="border border-white/10 bg-[#151b17] p-5">
            <h2 className="mb-5 text-base font-bold">Order summary</h2>
            <div className="flex justify-between text-sm text-zinc-400"><span>Items ({units})</span><span className="font-mono text-white">${total.toFixed(2)}</span></div>
            {MARKET_CRASH_ACTIVE && <div className="crash-checkout-savings"><span>Market Crash demo discount ({CRASH_DISCOUNT_PERCENT}%)</span><strong>−${(normalTotal-total).toFixed(2)}</strong></div>}
            <div className="mt-5 flex justify-between border-t border-white/10 pt-4 font-bold"><span>Item total</span><b className="font-mono text-green-400">${total.toFixed(2)}</b></div>
            <button type="button" className="crash-checkout-action mt-6 w-full rounded bg-[#00ff88] px-3 py-3 text-sm font-bold text-[#07130c] hover:bg-[#8bffc8]" onClick={completeDemoCheckout}>Complete demo checkout</button>
            <p className="mt-3 text-xs leading-relaxed text-zinc-400">Prototype only. Shipping and payments are not connected; no money will be charged.</p>
          </section>
        </div>
      )}
    </main>
  );
}
