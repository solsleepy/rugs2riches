"use client";

import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { findVariant } from "@/lib/products";
import { useCatalogue } from "@/components/CatalogueProvider";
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
  const {getProduct} = useCatalogue();
  const [items, setItems] = useState<BasketItem[]>([]);
  const [ready,setReady] = useState(false);
  useEffect(()=>{
    try {
      const saved=JSON.parse(sessionStorage.getItem("r2r-basket-v2") ?? "[]");
      if(Array.isArray(saved))setItems(saved.filter(item=>item && Number.isSafeInteger(item.quantity) && item.quantity>0 && item.quantity<=250 && typeof item.productId==="string" && typeof item.color==="string" && (item.size===null||typeof item.size==="string")));
    } catch {} finally {setReady(true);}
  },[]);
  useEffect(()=>{if(ready)try{sessionStorage.setItem("r2r-basket-v2",JSON.stringify(items));}catch{}},[items,ready]);

  const addItem = (variant: BasketVariant, qty = 1) => {
    const product = getProduct(variant.productId);
    if (!product || !findVariant(product, variant)?.available || qty > 250) return;
    setItems(prev=>{const next=addBasketItem(prev,variant,qty);return next.some(item=>item.quantity>250)?prev:next;});
  };

  const removeItem = (variant: BasketVariant) => {
    setItems((prev) => removeBasketItem(prev, variant));
  };

  const updateQty = (variant: BasketVariant, qty: number) => {
    setItems((prev) => updateBasketQuantity(prev, variant, Math.min(250,qty)));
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
