"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useBasket } from "@/components/BasketProvider";
import { useCatalogue } from "@/components/CatalogueProvider";
import { basketItemKey, basketVariantLabel } from "@/lib/basket";
import { getCurrentPrice, findVariant } from "@/lib/products";

export default function CheckoutPage() {
  const {items}=useBasket();
  const {getProduct,checkoutEnabled}=useCatalogue();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const rows=items.flatMap(item=>{
    const product=getProduct(item.productId);
    return product ? [{item,product,total:getCurrentPrice(product,item)*item.quantity}] : [];
  });
  const units=rows.reduce((sum,row)=>sum+row.item.quantity,0);
  const total=rows.reduce((sum,row)=>sum+row.total,0);
  const valid=rows.length===items.length&&rows.every(({product,item})=>findVariant(product,item)?.available);
  async function checkout(){
    if(busy||!valid||!checkoutEnabled)return;
    setBusy(true);setError("");
    try {
      const response=await fetch("/api/checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({items})});
      const result=await response.json();
      if(!response.ok||!result.checkoutUrl)throw new Error(result.error||"Checkout unavailable. Your basket is preserved.");
      window.location.assign(result.checkoutUrl);
    } catch(e){setError(e instanceof Error?e.message:"Unable to open Shopify checkout.");setBusy(false);}
  }
  return <main className="mx-auto min-h-[70vh] max-w-[1150px] px-4 py-10 md:px-8 md:py-16">
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
      <div><h1 className="text-4xl font-bold tracking-tight md:text-5xl">Checkout<span className="text-green-400">.</span></h1>
      <p className="mt-2 text-sm text-zinc-400">Review your basket before continuing to secure Shopify checkout.</p></div>
      <Link href="/basket" className="text-xs font-bold text-green-400 hover:text-white">Edit basket ↗</Link>
    </div>
    {!rows.length?<section className="border border-white/10 bg-[#101411] p-6"><h2 className="text-lg font-bold">Your basket is empty.</h2><Link href="/shop" className="button-primary mt-5">Explore the terminal ↗</Link></section>:
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_300px]">
        <section className="min-w-0 border border-white/10 bg-[#101411]">
          <div className="flex justify-between border-b border-white/10 px-4 py-3"><h2 className="text-sm font-bold">Order items</h2><span className="font-mono text-xs text-zinc-400">{units} UNITS</span></div>
          {rows.map(({item,product,total:lineTotal})=><div key={basketItemKey(item)} className="flex items-center gap-4 border-b border-white/10 p-4 last:border-b-0">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded border border-white/10 r2r-product-backlight"><Image src={findVariant(product,item)?.image??product.image} alt={product.name} fill sizes="64px" className="object-contain p-1" unoptimized/></div>
            <div className="min-w-0 flex-1"><Link href={`/product/${product.id}`} className="font-bold hover:text-green-400">{product.name}</Link><p className="mt-1 text-xs text-zinc-400">{basketVariantLabel(item)} · {item.quantity} × £{getCurrentPrice(product,item).toFixed(2)}</p></div>
            <b className="shrink-0 font-mono text-sm text-green-400">£{lineTotal.toFixed(2)}</b>
          </div>)}
        </section>
        <section className="border border-white/10 bg-[#151b17] p-5">
          <h2 className="mb-5 text-base font-bold">Order summary</h2>
          <div className="flex justify-between text-sm text-zinc-400"><span>Items ({units})</span><span>£{total.toFixed(2)}</span></div>
          <div className="mt-5 flex justify-between border-t border-white/10 pt-4 font-bold"><span>Item total</span><b className="font-mono text-green-400">£{total.toFixed(2)}</b></div>
          <button type="button" disabled={!checkoutEnabled||busy||!valid} className="mt-6 w-full rounded bg-[#00ff88] px-3 py-3 text-sm font-bold text-[#07130c] hover:bg-[#8bffc8] disabled:opacity-40" onClick={checkout}>{busy?"Connecting…":"Continue to Shopify checkout"}</button>
          {!checkoutEnabled&&<p role="status" className="mt-3 text-xs text-amber-300">Catalogue preview: Shopify checkout is not open yet. No payment or order will be placed.</p>}
          {!valid&&<p role="alert" className="mt-3 text-xs text-red-400">An item is unavailable. Update your basket.</p>}
          {error&&<p role="alert" className="mt-3 text-sm text-red-400">{error}</p>}
          <p className="mt-3 text-xs leading-relaxed text-zinc-400">Shopify confirms availability, final price, shipping, taxes and payment. No order is placed until you complete Shopify checkout.</p>
        </section>
      </div>}
  </main>
}
