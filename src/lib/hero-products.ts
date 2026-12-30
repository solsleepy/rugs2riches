import type { Product } from "./products";

export type HeroProduct = Pick<Product,"id"|"name"|"image">;

// Respect Shopify's ranking for the live products, but never promote unavailable
// items or missing images. Featured catalogue picks are the fail-soft fallback.
export function selectHeroProducts(products:Product[],rankedHandles:string[],limit=5):HeroProduct[] {
  const eligible=products.filter(p=>p.variants.some(v=>v.available)&&p.image!=="/logo.svg");
  const fallbackIds=["r2r-hoodie","diamond-hat","r2r-tee"];
  const ordered=[
    ...rankedHandles.map(handle=>eligible.find(p=>p.handle===handle)),
    ...fallbackIds.map(id=>eligible.find(p=>p.id===id)),
    ...eligible,
  ];
  const seen=new Set<string>();
  return ordered.flatMap(p=>{
    if(!p||seen.has(p.id))return [];
    seen.add(p.id);
    return [{id:p.id,name:p.name,image:p.image}];
  }).slice(0,limit);
}
