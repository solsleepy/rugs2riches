import { NextResponse } from "next/server";
import { products } from "@/lib/products";
import { ACTIVE_WINDOW_MS, PRESENCE_SCRIPT, parseHeartbeat, unpackPresence } from "@/lib/presence";

const ids = products.map(product => product.id);

function reply(status: "live" | "unconfigured" | "unavailable", data: ReturnType<typeof unpackPresence> = null, httpStatus = 200) {
  return NextResponse.json({ status, count: data?.count ?? null, interests: data?.interests ?? null }, { status: httpStatus, headers: { "Cache-Control": "no-store, private" } });
}

export async function POST(request: Request) {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (!url || !token) return reply("unconfigured");

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== (request.headers.get("host") ?? new URL(request.url).host).toLowerCase()) return reply("unavailable", null, 403);
    } catch { return reply("unavailable", null, 403); }
  }

  try {
    // Check the actual body length as well as the optional header.
    if (Number(request.headers.get("content-length") ?? 0) > 2048) return reply("unavailable", null, 413);
    const raw = await request.text();
    if (raw.length > 2048) return reply("unavailable", null, 413);
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { return reply("unavailable", null, 400); }
    const heartbeat = parseHeartbeat(parsed, ids);
    if (!heartbeat) return reply("unavailable", null, 400);

    const environment = process.env.VERCEL_ENV === "production" ? "production" : (process.env.VERCEL_GIT_COMMIT_REF ?? "development");
    // Group all temporary keys in a single Redis hash slot and isolate previews.
    const prefix = `r2r:presence:v2:{${environment}}`;
    const keys = [`${prefix}:online`, ...ids.flatMap(id => ["total", "viewing", "watchlist", "basket"].map(signal => `${prefix}:${id}:${signal}`))];
    const command = [
      "EVAL", PRESENCE_SCRIPT, keys.length, ...keys, Date.now(), ACTIVE_WINDOW_MS,
      heartbeat.id, JSON.stringify(ids), heartbeat.viewing ?? "", JSON.stringify(heartbeat.watchlist), JSON.stringify(heartbeat.basket),
    ];
    // One atomic operation updates the anonymous presence sets and returns counts.
    const response = await fetch(url.replace(/\/+$/, ""), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return reply("unavailable");
    const payload = await response.json();
    if (payload?.error) return reply("unavailable");
    const data = unpackPresence(payload?.result, ids);
    return data ? reply("live", data) : reply("unavailable");
  } catch {
    return reply("unavailable");
  }
}
