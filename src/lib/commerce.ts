import { normalizeCatalogue, products, type SourceProduct, type Product } from "./products";
import type { BasketItem } from "./basket";
import { findVariant } from "./products";

const domain = "mvwh73-tj.myshopify.com";
const api = "2026-10";
type GraphQLResult<T> = {data?:T;errors?:{message:string}[]};
async function shopify<T>(query:string, variables:Record<string,unknown>, mode:"catalogue"|"checkout", buyerIp?:string) {
  const token=process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN;
  const publicToken=process.env.SHOPIFY_STOREFRONT_PUBLIC_TOKEN;
  const headers:Record<string,string>={"Content-Type":"application/json"};
  if(token) headers["Shopify-Storefront-Private-Token"]=token;
  else if(publicToken) headers["X-Shopify-Storefront-Access-Token"]=publicToken;
  if(buyerIp) headers["Shopify-Storefront-Buyer-IP"]=buyerIp;
  const response=await fetch(`https://${domain}/api/${api}/graphql.json`,{method:"POST",headers,body:JSON.stringify({query,variables}),
    ...(mode==="catalogue"?{next:{revalidate:60}}:{cache:"no-store" as const}),signal:AbortSignal.timeout(9000)});
  const result:GraphQLResult<T>=await response.json();
  if(!response.ok||result.errors?.length||!result.data) throw new Error("Shopify storefront unavailable");
  return result.data;
}
type Connection<T>={nodes:T[];pageInfo:{hasNextPage:boolean;endCursor:string|null}};
type RawProduct=Omit<SourceProduct,"images"|"variants"> & {images:Connection<SourceProduct["images"][number]>;variants:Connection<SourceProduct["variants"][number]>};
const query=`query R2RCatalogue($after:String) @inContext(country:GB) {
  products(first:20,after:$after) { nodes { id title handle description descriptionHtml productType
    images(first:50){nodes{url altText} pageInfo{hasNextPage endCursor}}
    variants(first:100){nodes{id title selectedOptions{name value} price{amount currencyCode} availableForSale image{url}} pageInfo{hasNextPage endCursor}}
  } pageInfo{hasNextPage endCursor} }
}`;
export type Catalogue={products:Product[];live:boolean;checkoutEnabled:boolean};
export function publicCheckoutAllowed(){return process.env.VERCEL_ENV!=="production" || process.env.R2R_ENABLE_PUBLIC_CHECKOUT==="1";}
export async function getCatalogue(fresh=false):Promise<Catalogue> {
  // Production browsing uses the live catalogue while order checkout remains independently gated.
  const checkoutEnabled=publicCheckoutAllowed();
  try {
    let cursor:string|null=null; const rows:SourceProduct[]=[];
    for(let page=0;page<20;page++) {
      const data: {products:Connection<RawProduct>}=await shopify(query,{after:cursor},fresh?"checkout":"catalogue");
      for(const p of data.products.nodes) {
        if(p.variants.pageInfo.hasNextPage||p.images.pageInfo.hasNextPage) throw new Error("Catalogue pagination exceeds supported limit");
        rows.push({...p,images:p.images.nodes,variants:p.variants.nodes});
      }
      if(!data.products.pageInfo.hasNextPage) return {products:normalizeCatalogue(rows),live:true,checkoutEnabled};
      cursor=data.products.pageInfo.endCursor;
    }
    throw new Error("Catalogue too large");
  } catch {
    // If Shopify is not reachable, show the imported catalogue but never take demo payments.
    return {products,live:false,checkoutEnabled:false};
  }
}
// Shopify's own best-selling order; only the homepage needs this separate read.
export async function getBestSellingHandles():Promise<string[]> {
  try {
    const result=await shopify<{products:{nodes:{handle:string}[]}}>(
      `query R2RBestSellers @inContext(country:GB) { products(first:50,sortKey:BEST_SELLING){nodes{handle}} }`,
      {},"catalogue");
    return result.products.nodes.map(p=>p.handle);
  } catch { return []; }
}
export function checkoutLines(items:BasketItem[], catalogue:Product[]) {
  if(!Array.isArray(items)||!items.length||items.length>50) throw new Error("Your basket is empty or too large.");
  const quantities=new Map<string,number>();
  for(const item of items) {
    if(!item||typeof item.productId!=="string"||typeof item.color!=="string"||!(item.size===null||typeof item.size==="string")||!Number.isSafeInteger(item.quantity)||item.quantity<1||item.quantity>250) throw new Error("Invalid basket item.");
    const p=catalogue.find(p=>p.id===item.productId);
    const v=p&&findVariant(p,item);
    if(!v?.available) throw new Error("An item or variant is no longer available. Please update your basket.");
    const quantity=(quantities.get(v.id)??0)+item.quantity;
    if(quantity>250) throw new Error("Maximum 250 units per variant.");
    quantities.set(v.id,quantity);
  }
  return Array.from(quantities,([merchandiseId,quantity])=>({merchandiseId,quantity}));
}
type CartPayload={cartCreate:{cart:{checkoutUrl:string;totalQuantity:number;lines:{nodes:{quantity:number;merchandise:{id:string}}[]};cost:{subtotalAmount:{amount:string;currencyCode:string}}}|null;userErrors:{message:string}[];warnings:{message:string}[]}};
export async function createCheckout(items:BasketItem[],buyerIp?:string) {
  if(!publicCheckoutAllowed()) throw new Error("Public checkout is not open yet. Your basket is preserved.");
  const catalogue=await getCatalogue(true);
  if(!catalogue.checkoutEnabled) throw new Error("Shopify checkout is not open yet. Your basket is preserved.");
  const lines=checkoutLines(items,catalogue.products);
  const data=await shopify<CartPayload>(`mutation R2RCheckout($input:CartInput!) @inContext(country:GB) {cartCreate(input:$input){cart{checkoutUrl totalQuantity lines(first:100){nodes{quantity merchandise{... on ProductVariant{id}}}} cost{subtotalAmount{amount currencyCode}}} userErrors{message} warnings{message}}}`,
    {input:{lines,buyerIdentity:{countryCode:"GB"}}},"checkout",buyerIp);
  const result=data.cartCreate;
  if(result.userErrors.length||result.warnings.length||!result.cart) throw new Error("Shopify could not confirm all your items. Please check your basket.");
  const actual=result.cart.lines.nodes;
  if(actual.length!==lines.length||lines.some(l=>!actual.some(a=>a.merchandise.id===l.merchandiseId&&a.quantity===l.quantity))) throw new Error("Shopify changed an item or quantity. Please check your basket.");
  const url=new URL(result.cart.checkoutUrl);
  if(url.protocol!=="https:"||!(url.hostname===domain||url.hostname==="checkout.shopify.com"||url.hostname==="shopify.com")) throw new Error("Checkout URL could not be verified.");
  return {checkoutUrl:url.toString(),subtotal:result.cart.cost.subtotalAmount};
}
