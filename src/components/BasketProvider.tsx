"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { getProduct } from "@/lib/products";
import {
  addBasketItem, removeBasketItem, updateBasketQuantity, isValidBasketSize,
  type BasketItem, type BasketVariant,
} from "@/lib/basket";

type BasketContextType = {
  items: BasketItem[];
  addItem: (variant: BasketVariant, qty?: number) => void;
  removeItem: (variant: BasketVariant) => void;
  updateQty: (variant: BasketVariant, qty: number) => void;
  clear: () => void;
};

const BasketContext = createContext<BasketContextType | null>(null);

export function BasketProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<BasketItem[]>([]);

  const addItem = (variant: BasketVariant, qty = 1) => {
    const product = getProduct(variant.productId);
    if (!product || !product.colors.some((color) => color.name === variant.color) ||
      !isValidBasketSize(product.sizes, variant.size)) return;
    setItems((prev) => addBasketItem(prev, variant, qty));
  };

  const removeItem = (variant: BasketVariant) => {
    setItems((prev) => removeBasketItem(prev, variant));
  };

  const updateQty = (variant: BasketVariant, qty: number) => {
    setItems((prev) => updateBasketQuantity(prev, variant, qty));
  };

  const clear = () => setItems([]);

  return (
    <BasketContext.Provider value={{ items, addItem, removeItem, updateQty, clear }}>
      {children}
    </BasketContext.Provider>
  );
}

export function useBasket() {
  const ctx = useContext(BasketContext);
  if (!ctx) throw new Error("useBasket must be inside BasketProvider");
  return ctx;
}
