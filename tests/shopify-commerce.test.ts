import test from "node:test";
import assert from "node:assert/strict";
import { products, findVariant, getCurrentPrice, imagesForColour, normalizeCatalogue } from "../src/lib/products";
import { checkoutLines, createCheckout, getCatalogue } from "../src/lib/commerce";
import snapshot from "../src/lib/shopify-catalog-snapshot.json";

test("catalogue uses seven Shopify products, current variants and mockups",()=>{
  assert.equal(products.length,7);
  assert.equal(products.find(p=>p.id==="mouse-pad")?.basePrice,12);
  assert.equal(products.find(p=>p.id==="black-glossy-mug")?.sizes?.length,1);
  assert.equal(products.find(p=>p.id==="coin-toy"),undefined);
  assert.equal(products.find(p=>p.id==="iphone-case")?.variants.length,14);
  const tee=products.find(p=>p.id==="r2r-tee")!;
  assert.equal(tee.name,"R2R Signature Graphic Oversized T-Shirt");
  assert.equal(getCurrentPrice(tee,{color:"Default",size:"2XL"}),21.5);
  assert.ok(tee.images.every(i=>i.src.startsWith("https://cdn.shopify.com/")));
  assert.match(tee.details,/organic/i);
});
test("exact variant IDs and quantities, rejects unavailable and unsupported iPhone options",()=>{
  const tee={productId:"r2r-tee",color:"Default",size:"2XL",quantity:2};
  const mug={productId:"black-glossy-mug",color:"Default",size:"11 oz",quantity:1};
  assert.deepEqual(checkoutLines([tee,mug],products),[
    {merchandiseId:findVariant(products.find(p=>p.id===tee.productId)!,tee)?.id,quantity:2},
    {merchandiseId:findVariant(products.find(p=>p.id===mug.productId)!,mug)?.id,quantity:1}
  ]);
  assert.throws(()=>checkoutLines([{productId:"iphone-case",color:"Default",size:"iPhone 14",quantity:1}],products));
  const iphone15={productId:"iphone-case",color:"Default",size:"iPhone 15",quantity:1};
  assert.deepEqual(checkoutLines([iphone15],products),[{merchandiseId:findVariant(products.find(p=>p.id===iphone15.productId)!,iphone15)?.id,quantity:1}]);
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
    const items=[{productId:"r2r-tee",color:"Default",size:"2XL",quantity:2},{productId:"black-glossy-mug",color:"Default",size:"11 oz",quantity:1}];
    const result=await createCheckout(items);
    assert.match(result.checkoutUrl,/checkouts\/test/);
    changed=true;
    await assert.rejects(()=>createCheckout(items),/changed an item/);
    assert.equal(cartCalls,2);
  }finally{global.fetch=original}
});

test("colour galleries use only the active colour, including variant-specific primary images",()=>{
  for(const id of ["rug-hat","diamond-hat"]){
    const cap=products.find(p=>p.id===id)!;
    for(const color of ["Black","Charcoal Grey"]) {
      const images=imagesForColour(cap,color);
      assert.equal(images.length,id==="rug-hat"?6:4);
      assert.ok(images.every(i=>i.color===color));
      assert.ok(images.some(i=>i.src===cap.variants.find(v=>v.color===color)?.image));
      assert.ok(!images.some(i=>i.color!==color));
    }
  }
  const hoodie=products.find(p=>p.id==="r2r-hoodie")!;
  assert.equal(hoodie.colors.length,1);
  assert.equal(imagesForColour(hoodie,"Default").length,5);
});
test("production public preview cannot create checkout even when Storefront API exists",async()=>{
  const prev=process.env.VERCEL_ENV, old=process.env.R2R_ENABLE_PUBLIC_CHECKOUT, original=global.fetch;
  process.env.VERCEL_ENV="production";delete process.env.R2R_ENABLE_PUBLIC_CHECKOUT;
  let calls=0;global.fetch=async()=>{calls++;return Response.json({data:{products:{nodes:snapshot.map(p=>({...p,images:{nodes:p.images,pageInfo:{hasNextPage:false}},variants:{nodes:p.variants,pageInfo:{hasNextPage:false}}})),pageInfo:{hasNextPage:false}}}})};
  try{
    const catalogue=await getCatalogue();
    assert.equal(catalogue.live,true);
    assert.equal(catalogue.checkoutEnabled,false);
    assert.equal(catalogue.products.length,7);
    await assert.rejects(()=>createCheckout([{productId:"mouse-pad",color:"Default",size:null,quantity:1}]),/not open/);
    assert.equal(calls,1);
  }finally{if(prev===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=prev;if(old===undefined)delete process.env.R2R_ENABLE_PUBLIC_CHECKOUT;else process.env.R2R_ENABLE_PUBLIC_CHECKOUT=old;global.fetch=original;}
});

test("a changed Shopify image is automatically used on the next catalogue fetch",async()=>{
  const original=global.fetch;
  const nextImage="https://cdn.shopify.com/s/files/1/1042/5896/1792/files/mouse-pad-new.png?v=1";
  global.fetch=async(_url,options)=>{
    assert.equal((options as {next?:{revalidate:number}}).next?.revalidate,60);
    const nodes=snapshot.map(p=>({...p,images:{nodes:p.handle==="mouse-pad"?[{url:nextImage,altText:"New mouse pad mockup"}]:p.images,pageInfo:{hasNextPage:false}},variants:{nodes:p.variants,pageInfo:{hasNextPage:false}}}));
    return Response.json({data:{products:{nodes,pageInfo:{hasNextPage:false}}}});
  };
  try{
    const catalogue=await getCatalogue();
    assert.equal(catalogue.products.find(p=>p.id==="mouse-pad")?.image,nextImage);
  }finally{global.fetch=original}
});

test("homepage bestseller request uses Shopify ranking and fails soft",async()=>{
  const {getBestSellingHandles}=await import("../src/lib/commerce");
  const original=global.fetch;
  const handles=["r2r-signature-graphic-hoodie","r2r-signature-chart-cap"];
  global.fetch=async(_url,options)=>{
    assert.match(JSON.parse(String(options?.body)).query,/sortKey:BEST_SELLING/);
    assert.equal((options as {next?:{revalidate:number}}).next?.revalidate,60);
    return Response.json({data:{products:{nodes:handles.map(handle=>({handle}))}}});
  };
  try{
    assert.deepEqual(await getBestSellingHandles(),handles);
    global.fetch=async()=>Response.json({errors:[{message:"Unavailable"}]});
    assert.deepEqual(await getBestSellingHandles(),[]);
  }finally{global.fetch=original;}
});

test("hero follows ranked products and skips unavailable or image-less products",async()=>{
  const {selectHeroProducts}=await import("../src/lib/hero-products");
  const rank=["r2r-signature-black-glossy-mug","r2r-signature-chart-cap","r2r-signature-black-glossy-mug"];
  assert.deepEqual(selectHeroProducts(products,rank,2).map(p=>p.id),["black-glossy-mug","rug-hat"]);
  assert.deepEqual(selectHeroProducts(products,[],3).map(p=>p.id),["r2r-hoodie","diamond-hat","r2r-tee"]);
  const unavailable=products.map(p=>p.id==="black-glossy-mug"?{...p,variants:p.variants.map(v=>({...v,available:false}))}:p.id==="rug-hat"?{...p,image:"/logo.svg"}:p);
  assert.equal(selectHeroProducts(unavailable,rank,5).some(p=>p.id==="black-glossy-mug"||p.id==="rug-hat"),false);
  assert.deepEqual(selectHeroProducts([],rank),[]);
});

test("iPhone models and mockups remain newest-first and match their exact variants",()=>{
  const product=products.find(p=>p.id==="iphone-case")!;
  assert.deepEqual(product.sizes,["iPhone 18 Pro Max","iPhone 18 Pro","iPhone 17 Pro Max","iPhone 17 Pro","iPhone 17 Air","iPhone 17","iPhone 16 Pro Max","iPhone 16 Pro","iPhone 16 Plus","iPhone 16","iPhone 15 Pro Max","iPhone 15 Pro","iPhone 15 Plus","iPhone 15"]);
  assert.deepEqual(product.images.map(i=>i.src),product.variants.map(v=>v.image));
  assert.equal(product.image,product.variants[0].image);
  const variant=findVariant(product,{color:"Default",size:"iPhone 18 Pro Max"});
  assert.equal(variant?.size,"iPhone 18 Pro Max");
  assert.equal(variant?.image,product.image);
});

test("new Shopify products classify automatically without changing their handles or variants",()=>{
  const fixture=snapshot.find(p=>p.handle==="r2r-signature-graphic-oversized-t-shirt")!;
  const additions=[
    {handle:"r2r-professional-trader-oversized-t-shirt",title:"R2R Professional Trader Oversized T-Shirt",productType:"T-SHIRT",expected:"tshirt"},
    {handle:"r2r-buy-the-dip-oversized-t-shirt",title:"R2R Buy The Dip Oversized T-Shirt",productType:"",expected:"tshirt"},
    {handle:"r2r-diamond-hands-dad-hat",title:"R2R Diamond Hands dad hat",productType:"EMBROIDERY",expected:"hat"},
    {handle:"new-market-cap-tee",title:"R2R Market Cap Tee",productType:"EMBROIDERY",expected:"tshirt"},
    {handle:"new-graphic-hoodie",title:"R2R Graphic Hoodie",productType:"T-SHIRT",expected:"hoodie"},
    {handle:"new-iphone-case",title:"R2R iPhone 18 Pro Max Case",productType:"PHONE-CASE",expected:"case"},
    {handle:"new-mug",title:"R2R Buy the Dip Mug",productType:"T-SHIRT",expected:"accessory"},
    {handle:"new-headwear",title:"R2R Limited Edition",productType:"Baseball Caps",expected:"hat"},
    {handle:"new-surprise",title:"R2R Limited Edition",productType:"EMBROIDERY",expected:"accessory"},
  ];
  const rows=normalizeCatalogue(additions.map(a=>({...fixture,...a})));
  assert.equal(rows.length,additions.length);
  rows.forEach((product,index)=>{
    assert.equal(product.id,additions[index].handle);
    assert.equal(product.handle,additions[index].handle);
    assert.equal(product.type,additions[index].expected);
    assert.deepEqual(product.variants.map(v=>v.id),fixture.variants.map(v=>v.id));
    assert.equal(product.category,"new");
  });
  assert.equal(products.find(p=>p.id==="r2r-hoodie")?.type,"hoodie");
  assert.equal(products.find(p=>p.id==="black-glossy-mug")?.type,"accessory");
  assert.equal(products.find(p=>p.id==="mouse-pad")?.type,"accessory");
});
