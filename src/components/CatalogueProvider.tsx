"use client";
import {createContext,useContext,useMemo,type ReactNode} from "react";
import type {Product} from "@/lib/products";
type Catalogue={products:Product[];live:boolean;checkoutEnabled:boolean;getProduct:(id:string)=>Product|undefined};
const Context=createContext<Catalogue|null>(null);
export function CatalogueProvider({products,live,checkoutEnabled,children}:{products:Product[];live:boolean;checkoutEnabled:boolean;children:ReactNode}) {
  const value=useMemo(()=>({products,live,checkoutEnabled,getProduct:(id:string)=>products.find(p=>p.id===id)}),[products,live,checkoutEnabled]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useCatalogue() {
  const context=useContext(Context);if(!context)throw new Error("CatalogueProvider missing");
  return context;
}
