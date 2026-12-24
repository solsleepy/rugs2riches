"use client";

import { createContext, useContext, useState, ReactNode } from "react";

type BasketItem = {
  productId: string;
  quantity: number;
  color: string;
};

type BasketContextType = {
  items: BasketItem[];
  addItem: (productId: string, color: string, qty?: number) => void;
  removeItem: (productId: string, color: string) => void;
  updateQty: (productId: string, color: string, qty: number) => void;
  clear: () => void;
};

const BasketContext = createContext<BasketContextType | null>(null);

export function BasketProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<BasketItem[]>([]);

  const addItem = (productId: string, color: string, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === productId && i.color === color);
      if (existing) {
        return prev.map((i) =>
          i.productId === productId && i.color === color
            ? { ...i, quantity: i.quantity + qty }
            : i
        );
      }
      return [...prev, { productId, quantity: qty, color }];
    });
  };

  const removeItem = (productId: string, color: string) => {
    setItems((prev) => prev.filter((i) => !(i.productId === productId && i.color === color)));
  };

  const updateQty = (productId: string, color: string, qty: number) => {
    if (qty <= 0) return removeItem(productId, color);
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId && i.color === color ? { ...i, quantity: qty } : i
      )
    );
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
