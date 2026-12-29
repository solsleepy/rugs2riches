"use client";
import {createContext,useContext,useMemo,type ReactNode} from "react";
import type {Product} from "@/lib/products";
type Catalogue={products:Product[];live:boolean;getProduct:(id:string)=>Product|undefined};
const Context=createContext<Catalogue|null>(null);
export function CatalogueProvider({products,live,children}:{products:Product[];live:boolean;children:ReactNode}) {
  const value=useMemo(()=>({products,live,getProduct:(id:string)=>products.find(p=>p.id===id)}),[products,live]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useCatalogue() {
  const context=useContext(Context);if(!context)throw new Error("CatalogueProvider missing");
  return context;
}
