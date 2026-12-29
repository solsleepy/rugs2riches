"use client";

import { useBasket } from "./BasketProvider";
import { basketItemKey, basketVariantLabel } from "@/lib/basket";
import { getCurrentPrice } from "@/lib/products";

import { useCatalogue } from "@/components/CatalogueProvider";

export function BasketTicker() {
  const {getProduct} = useCatalogue();
  const { items } = useBasket();

  if (items.length === 0) return null;

  const displayItems = items.map((item) => {
    const product = getProduct(item.productId);
    if (!product) return null;
    const price = getCurrentPrice(product,item) * item.quantity;
    return (
      <span key={basketItemKey(item)}>
        {product.name} · {basketVariantLabel(item)} ×{item.quantity} · <span className="text-green-400">£{price.toFixed(2)}</span>
      </span>
    );
  }).filter(Boolean);

  if (displayItems.length === 0) return null;

  return (
    <div className="flex-1 overflow-hidden mx-4 relative h-6 flex items-center">
      <div className="absolute inset-0 flex items-center">
        <div className="animate-ticker whitespace-nowrap text-sm opacity-80 flex items-center gap-6">
          {displayItems}
          <span className="opacity-40">•</span>
          {displayItems}
          <span className="opacity-40">•</span>
          {displayItems}
        </div>
      </div>
      <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-black to-transparent pointer-events-none" />
    </div>
  );
}
