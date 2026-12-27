import { NextResponse } from "next/server";

const ACTIVE_WINDOW_MS = 90_000;
const ID_PATTERN = /^(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i;

function reply(status: "live" | "unconfigured" | "unavailable", count: number | null = null, httpStatus = 200) {
  return NextResponse.json({ status, count }, { status: httpStatus, headers: { "Cache-Control": "no-store, private" } });
}

export async function POST(request: Request) {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (!url || !token) return reply("unconfigured");

  // Accept only same-origin browser requests when an Origin is present.
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(request.url).host) return reply("unavailable", null, 403);
    } catch { return reply("unavailable", null, 403); }
  }

  try {
    if (Number(request.headers.get("content-length") ?? 0) > 512) return reply("unavailable", null, 413);
    const body = await request.json();
    const id = body?.id;
    if (typeof id !== "string" || !ID_PATTERN.test(id)) return reply("unavailable", null, 400);

    // Keep preview counts separate from production counts even when using one store.
    const environment = process.env.VERCEL_ENV === "production" ? "production" : (process.env.VERCEL_GIT_COMMIT_REF ?? "development");
    const key = `r2r:presence:v1:${environment}`;
    const now = Date.now();
    const commands = [
      ["ZADD", key, now, id],
      ["ZREMRANGEBYSCORE", key, "-inf", now - ACTIVE_WINDOW_MS],
      ["ZCARD", key],
      ["EXPIRE", key, 180],
    ];
    // One atomic REST transaction records the heartbeat, prunes stale sessions,
    // returns the number of active browsers, and expires idle presence data.
    const response = await fetch(`${url.replace(/\/+$/, "")}/multi-exec`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(commands),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return reply("unavailable");
    const result: unknown = await response.json();
    if (!Array.isArray(result) || result.length !== 4 || result.some((entry) => !entry || typeof entry !== "object" || "error" in entry)) return reply("unavailable");
    const count = Number(result[2].result);
    if (!Number.isSafeInteger(count) || count < 0) return reply("unavailable");
    return reply("live", count);
  } catch {
    return reply("unavailable");
  }
}
