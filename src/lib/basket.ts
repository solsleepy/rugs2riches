export type BasketVariant = {
  productId: string;
  color: string;
  size: string | null;
};

export type BasketItem = BasketVariant & { quantity: number };

export function basketItemKey(variant: BasketVariant): string {
  return JSON.stringify([variant.productId, variant.color, variant.size]);
}

export function basketVariantLabel(variant: BasketVariant): string {
  return [variant.color === "Default" ? "" : variant.color, variant.size].filter(Boolean).join(" · ") || "Standard";
}

export function matchesBasketVariant(item: BasketVariant, variant: BasketVariant): boolean {
  return item.productId === variant.productId && item.color === variant.color && item.size === variant.size;
}

export function isValidBasketSize(sizes: readonly string[] | undefined, size: string | null): boolean {
  return sizes?.length ? size !== null && sizes.includes(size) : size === null;
}

export function addBasketItem(items: BasketItem[], variant: BasketVariant, quantity: number): BasketItem[] {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) return items;
  if (items.some((item) => matchesBasketVariant(item, variant))) {
    return items.map((item) =>
      matchesBasketVariant(item, variant) ? { ...item, quantity: item.quantity + quantity } : item
    );
  }
  return [...items, { ...variant, quantity }];
}

export function removeBasketItem(items: BasketItem[], variant: BasketVariant): BasketItem[] {
  return items.filter((item) => !matchesBasketVariant(item, variant));
}

export function updateBasketQuantity(items: BasketItem[], variant: BasketVariant, quantity: number): BasketItem[] {
  if (!Number.isSafeInteger(quantity)) return items;
  if (quantity <= 0) return removeBasketItem(items, variant);
  return items.map((item) =>
    matchesBasketVariant(item, variant) ? { ...item, quantity } : item
  );
}
