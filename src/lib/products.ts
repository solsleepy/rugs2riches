import { type ProductImage } from "./product-images";
import snapshot from "./shopify-catalog-snapshot.json";
import type { BasketVariant } from "./basket";

export type CommerceVariant = {
  id: string; color: string; size: string | null; price: number; available: boolean; image?: string;
};
export type Product = {
  id: string; handle: string; name: string; type: "hoodie" | "tshirt" | "hat" | "case" | "toy" | "accessory";
  basePrice: number; stock: number; sold: number; colors: {name: string; hex: string}[];
  sizes?: string[]; optionLabel?: string; variants: CommerceVariant[]; image: string; images: ProductImage[];
  description: string; details: string; category: "new" | "best-price" | "best-sellers";
};
export type SourceProduct = {
  id: string; title: string; handle: string; description: string; descriptionHtml: string; productType: string;
  images: {url: string; altText?: string | null}[];
  variants: {id: string; title: string; selectedOptions: {name:string; value:string}[]; price:{amount:string;currencyCode:string}; availableForSale:boolean; image?:{url:string}|null}[];
};
const known: Record<string, {id:string;type:Product["type"];category:Product["category"]}> = {
  "r2r-signature-chart-cap": {id:"rug-hat",type:"hat",category:"new"},
  "r2r-diamond-hands-hat": {id:"diamond-hat",type:"hat",category:"best-sellers"},
  "r2r-signature-graphic-hoodie": {id:"r2r-hoodie",type:"hoodie",category:"new"},
  "r2r-signature-graphic-oversized-t-shirt": {id:"r2r-tee",type:"tshirt",category:"best-price"},
  "r2r-signature-iphone-case": {id:"iphone-case",type:"case",category:"best-sellers"},
  "mouse-pad": {id:"mouse-pad",type:"accessory",category:"new"},
  "r2r-signature-black-glossy-mug": {id:"black-glossy-mug",type:"accessory",category:"new"},
};
// Existing IDs/types stay stable; new Shopify listings may have a blank or
// supplier-specific productType. Prefer the actual item noun at the end of
// the merchant title (e.g. "Market Cap T-Shirt"), then a recognized metadata type.
const typePatterns: [Product["type"], RegExp][] = [
  ["hoodie", /\b(?:hoodies|hoodie|hooded sweatshirt)s?$/],
  ["tshirt", /\b(?:t shirts?|tee shirts?|tshirts?|tees?|shirts?)$/],
  ["hat", /\b(?:hats?|caps?|beanies?|snapbacks?)$/],
  ["case", /\b(?:iphone|phone|smartphone|mobile|cell phone)(?: [a-z0-9]+)* cases?$/],
  ["toy", /\b(?:toys?|collectibles?|stress relievers?|stress balls?)$/],
  ["accessory", /\b(?:mugs?|mouse pads?|mousepads?|stickers?|bags?|bottles?|keyrings?|keychains?|accessories)$/],
];
function typeText(value:string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
}
function inferType(title:string,productType:string):Product["type"] {
  const name=typeText(title);
  const metadata=typeText(productType);
  return typePatterns.find(([,pattern])=>pattern.test(name))?.[0]
    ?? typePatterns.find(([,pattern])=>pattern.test(metadata))?.[0]
    ?? "accessory";
}
const colorHex: Record<string,string> = {Black:"#151515","Charcoal Grey":"#454545",White:"#eee"};
const clean = (s:string) => s.replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">");
function htmlText(s:string) {
  return clean(s.replace(/<\s*br\s*\/?\s*>/gi,"\n").replace(/<\/(?:p|div|li|tr|h[1-6])>/gi,"\n").replace(/<\/(?:td|th)>/gi," | ").replace(/<[^>]*>/g,"")).trim();
}
function imageOK(url:string) { return /^https:\/\/cdn\.shopify\.com\//.test(url); }
// Exact variant image association takes precedence. Match other mockups against
// the colour name in Shopify/Printful filenames or alt text (longest name first).
function colourKey(s:string) { return s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""); }
function colourForImage(image:{url:string;altText?:string|null},variants:CommerceVariant[],colors:{name:string}[]) {
  if(colors.length<2)return undefined;
  const exact=variants.find(v=>v.image===image.url);
  if(exact)return exact.color;
  const file=colourKey(new URL(image.url).pathname.split("/").pop()||"");
  const alt=colourKey(image.altText||"");
  return [...colors].sort((a,b)=>b.name.length-a.name.length).find(c=>{
    const k=colourKey(c.name);
    return ("-"+file+"-").includes("-"+k+"-")||("-"+alt+"-").includes("-"+k+"-");
  })?.name;
}
export function imagesForColour(product:Product,colour:string):ProductImage[] {
  if(product.colors.length<2)return product.images;
  const images=product.images.filter(i=>i.color===colour);
  // Never show a different colour's mockup if the selected variant lacks its own.
  if(images.length)return images;
  const variant=product.variants.find(v=>v.color===colour&&v.image);
  return variant?.image?[{src:variant.image,label:colour,color:colour}]:[{src:"/logo.svg",label:"Image coming soon",color:colour}];
}
function iPhoneModelRank(title:string) {
  const match=/^iPhone (\d+)(?: (.*))?$/.exec(title);
  if(!match)return 0;
  const trimRank:Record<string,number>={"Pro Max":5,"Pro":4,"Air":3,"Plus":2};
  return Number(match[1])*10+(trimRank[match[2]??""]??1);
}
export function normalizeCatalogue(source: SourceProduct[]): Product[] {
  return source.flatMap(p => {
    const config = known[p.handle] ?? {id:p.handle,type:inferType(p.title,p.productType),category:"new" as const};
    const allowed = p.variants.filter(v => v.price.currencyCode === "GBP" && Number.isFinite(Number(v.price.amount)) &&
      Number(v.price.amount) >= 0 && (config.id !== "iphone-case" || /^iPhone (15|16|17|18)(?: |$)/.test(v.title)));
    if (!allowed.length) return [];
    if (config.id==="iphone-case") allowed.sort((a,b)=>iPhoneModelRank(b.title)-iPhoneModelRank(a.title));
    const variants = allowed.map(v => {
      const color = v.selectedOptions.find(o => /^colou?r$/i.test(o.name))?.value ?? "Default";
      const other = v.selectedOptions.filter(o => !/^colou?r$/i.test(o.name) && o.value !== "Default Title");
      return {id:v.id,color,size:other.length ? other.map(o => o.value).join(" / ") : null,price:Number(v.price.amount),available:v.availableForSale,image:v.image && imageOK(v.image.url) ? v.image.url : undefined};
    });
    const colors = [...new Set(variants.map(v=>v.color))].map(name=>({name,hex:colorHex[name]??"#555"}));
    const sizes = [...new Set(variants.flatMap(v=>v.size?[v.size]:[]))];
    const basePrice = Math.min(...variants.map(v=>v.price));
    const variantImages = new Set(allowed.flatMap(v=>v.image?[v.image.url]:[]));
    const imported = p.images.filter(i=>imageOK(i.url) && (config.id !== "iphone-case" || variantImages.has(i.url)))
      .map((i,index)=>({src:i.url,label:i.altText||"Product view "+(index+1),color:colourForImage(i,variants,colors)}));
    if(config.id==="iphone-case") {
      // Keep model mockups in the same newest-first order as the selector,
      // including when the saved catalogue is used during an outage.
      const modelOrder=new Map(variants.map((v,i)=>[v.image,i]));
      imported.sort((a,b)=>(modelOrder.get(a.src)??Infinity)-(modelOrder.get(b.src)??Infinity));
    }
    const images: ProductImage[] = imported.filter((i,index,list)=>list.findIndex(j=>j.src===i.src)===index);
    if (!images.length) images.push({src:"/logo.svg",label:"Product image coming soon"});
    // Render merchant-provided text rather than arbitrary HTML. Retain specs and care notes.
    const full = htmlText(p.descriptionHtml || p.description);
    const description = full.split(/\n\s*\n|\nProduct details/i)[0] || p.description;
    const details = full.slice(description.length).trim() || full;
    return [{...config,handle:p.handle,name:p.title,basePrice,stock:variants.some(v=>v.available)?250:0,sold:0,
      colors,sizes:sizes.length?sizes:undefined,optionLabel:config.id==="iphone-case"?"Model":sizes.length?"Size":undefined,
      variants,image:images[0].src,images,description,details}];
  });
}
export const products = normalizeCatalogue(snapshot);
export function getCurrentPrice(product: Product, variant?: Pick<BasketVariant,"color"|"size">) {
  return variant ? findVariant(product,variant)?.price ?? product.basePrice : product.basePrice;
}
export function findVariant(product: Product, variant: Pick<BasketVariant,"color"|"size">) {
  return product.variants.find(v=>v.color===variant.color && v.size===variant.size);
}
export function getProduct(id:string) { return products.find(p=>p.id===id); }
export const marketMoves: Record<string,number> = {"diamond-hat":8.42,"r2r-hoodie":-5.18,"r2r-tee":3.64,"rug-hat":-2.31,"iphone-case":6.12};
