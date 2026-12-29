import { NextResponse } from "next/server";
import {createCheckout} from "@/lib/commerce";
export async function POST(request:Request) {
  try {
    const origin=request.headers.get("origin");
    if(!origin||new URL(origin).host!==(request.headers.get("host")||new URL(request.url).host)) return NextResponse.json({error:"Invalid request."},{status:403});
    const raw=await request.text();
    if(raw.length>20000) return NextResponse.json({error:"Basket too large."},{status:413});
    const {items}=JSON.parse(raw);
    const ip=request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const result=await createCheckout(items,ip);
    return NextResponse.json(result,{headers:{"Cache-Control":"no-store"}});
  } catch(error) {
    return NextResponse.json({error:error instanceof Error ? error.message : "Checkout unavailable. Your basket is preserved."},{status:409,headers:{"Cache-Control":"no-store"}});
  }
}
