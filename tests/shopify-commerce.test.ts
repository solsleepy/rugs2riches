import test from "node:test";
import assert from "node:assert/strict";
import { products, findVariant, getCurrentPrice } from "../src/lib/products";
import { checkoutLines, createCheckout, getCatalogue } from "../src/lib/commerce";
import snapshot from "../src/lib/shopify-catalog-snapshot.json";

test("catalogue uses seven Shopify products, current variants and mockups",()=>{
  assert.equal(products.length,7);
  assert.equal(products.find(p=>p.id==="mouse-pad")?.basePrice,12);
  assert.equal(products.find(p=>p.id==="black-glossy-mug")?.sizes?.length,2);
  assert.equal(products.find(p=>p.id==="coin-toy"),undefined);
  assert.equal(products.find(p=>p.id==="iphone-case")?.variants.length,6);
  const tee=products.find(p=>p.id==="r2r-tee")!;
  assert.equal(tee.name,"R2R Signature Graphic Oversized T-Shirt");
  assert.equal(getCurrentPrice(tee,{color:"Default",size:"2XL"}),21.5);
  assert.ok(tee.images.every(i=>i.src.startsWith("https://cdn.shopify.com/")));
  assert.match(tee.details,/organic/i);
});
test("exact variant IDs and quantities, rejects unavailable and older iPhone options",()=>{
  const tee={productId:"r2r-tee",color:"Default",size:"2XL",quantity:2};
  const mug={productId:"black-glossy-mug",color:"Default",size:"15 oz",quantity:1};
  assert.deepEqual(checkoutLines([tee,mug],products),[
    {merchandiseId:findVariant(products.find(p=>p.id===tee.productId)!,tee)?.id,quantity:2},
    {merchandiseId:findVariant(products.find(p=>p.id===mug.productId)!,mug)?.id,quantity:1}
  ]);
  assert.throws(()=>checkoutLines([{productId:"iphone-case",color:"Default",size:"iPhone 15",quantity:1}],products));
  assert.throws(()=>checkoutLines([{...tee,size:"S",quantity:0}],products));
});
test("locked Shopify is fail-closed; no fake order or cart",async()=>{
  const original=global.fetch;
  global.fetch=async()=>Response.json({errors:[{message:"Online Store channel is locked."}]});
  try{
    assert.equal((await getCatalogue()).live,false);
    await assert.rejects(()=>createCheckout([{productId:"mouse-pad",color:"Default",size:null,quantity:1}]),/not open/);
  }finally{global.fetch=original}
});
test("live storefront refresh + cart handoff with exact variants; rejects changed quantities",async()=>{
  const original=global.fetch; let changed=false; let cartCalls=0;
  global.fetch=async(_url,opts)=>{
    const q=JSON.parse(String(opts?.body));
    if(q.query.includes("R2RCatalogue"))return Response.json({data:{products:{nodes:snapshot.map(p=>({...p,images:{nodes:p.images,pageInfo:{hasNextPage:false}},variants:{nodes:p.variants,pageInfo:{hasNextPage:false}}})),pageInfo:{hasNextPage:false}}}});
    cartCalls++;
    assert.equal(q.variables.input.lines.length,2);
    const lines=q.variables.input.lines;
    return Response.json({data:{cartCreate:{cart:{checkoutUrl:"https://mvwh73-tj.myshopify.com/checkouts/test",totalQuantity:3,lines:{nodes:lines.map((l:{merchandiseId:string;quantity:number},i:number)=>({merchandise:{id:l.merchandiseId},quantity:changed&&i===0?1:l.quantity}))},cost:{subtotalAmount:{amount:"55.00",currencyCode:"GBP"}}},userErrors:[],warnings:[]}}});
  };
  try{
    const items=[{productId:"r2r-tee",color:"Default",size:"2XL",quantity:2},{productId:"black-glossy-mug",color:"Default",size:"15 oz",quantity:1}];
    const result=await createCheckout(items);
    assert.match(result.checkoutUrl,/checkouts\/test/);
    changed=true;
    await assert.rejects(()=>createCheckout(items),/changed an item/);
    assert.equal(cartCalls,2);
  }finally{global.fetch=original}
});
