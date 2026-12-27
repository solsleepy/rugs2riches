/** Provider-neutral chart data. The demo stream is not paid-order data. */
export const TIMEFRAMES = {
  "1m": 60_000,
  "5m": 5 * 60_000,
  "1h": 60 * 60_000,
  "4h": 4 * 60 * 60_000,
  "1d": 24 * 60 * 60_000,
} as const;
export type Timeframe = keyof typeof TIMEFRAMES;
export const TICK_INTERVAL = 4_000;
export const HISTORY_CANDLES = 36;
// Max ±0.40% around the reference; the full illustrative high/low envelope is <1%.
export const MAX_SIMULATED_DEVIATION = 0.004;

export type MarketTick = {
  time: number;
  price: number;
  quantity: number;
  side: "buy" | "sell";
  source: "simulation" | "paid-order" | "catalogue";
};
export type MarketCandle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  tickCount: number;
};

export function bucketStart(time: number, timeframe: Timeframe): number {
  return Math.floor(time / TIMEFRAMES[timeframe]) * TIMEFRAMES[timeframe];
}
export function tickStart(time: number): number {
  return Math.floor(time / TICK_INTERVAL) * TICK_INTERVAL;
}
function productSeed(key: string): number {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 16777619);
  return hash >>> 0;
}
function hashFraction(index: number, seed: number): number {
  let v = (index ^ seed) | 0;
  v = Math.imul(v ^ (v >>> 16), 0x7feb352d);
  v = Math.imul(v ^ (v >>> 15), 0x846ca68b);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
}

function samplePriceWithSeed(referencePrice: number, seed: number, time: number): number {
  if (!Number.isFinite(referencePrice) || referencePrice <= 0) return 0;
  const index = Math.floor(time / TICK_INTERVAL);
  const phase = seed % 6283 / 1000;
  // Slow, medium and fast components make all five aggregations use one consistent stream.
  const slow = 0.0013 * Math.sin(index / 24000 + phase);
  const medium = 0.0012 * Math.sin(index / 700 + phase * .71);
  const fast = 0.0010 * Math.sin(index / 13 + phase * 1.33);
  const jitter = 0.0004 * (hashFraction(index, seed) * 2 - 1);
  const change = Math.max(-MAX_SIMULATED_DEVIATION, Math.min(MAX_SIMULATED_DEVIATION, slow + medium + fast + jitter));
  return Math.round(referencePrice * (1 + change) * 10000) / 10000;
}

export function simulatedTick(referencePrice: number, productKey: string, time: number): MarketTick {
  const seed = productSeed(productKey);
  const t = tickStart(time);
  const p = samplePriceWithSeed(referencePrice, seed, t);
  const previous = samplePriceWithSeed(referencePrice, seed, t - TICK_INTERVAL);
  return {
    time: t, price: p,
    quantity: 1 + Math.floor(hashFraction(t / TICK_INTERVAL, seed ^ 0x65980) * 3),
    side: p >= previous ? "buy" : "sell",
    source: "simulation",
  };
}

function candleFromTick(t: MarketTick, timeframe: Timeframe): MarketCandle {
  return { time: bucketStart(t.time, timeframe), open: t.price, high: t.price, low: t.price, close: t.price, tickCount: 1 };
}

/** Aggregate ordered price ticks, including real provider ticks once available. */
export function appendMarketTick(
  candles: readonly MarketCandle[], tick: MarketTick, timeframe: Timeframe, limit = HISTORY_CANDLES
): MarketCandle[] {
  const start = bucketStart(tick.time, timeframe);
  const last = candles.at(-1);
  if (!last || start > last.time) return [...candles, candleFromTick(tick, timeframe)].slice(-limit);
  if (start < last.time) return [...candles]; // Late events are handled by a future authoritative history rebuild.
  return [...candles.slice(0, -1), {
    ...last, high: Math.max(last.high, tick.price), low: Math.min(last.low, tick.price),
    close: tick.price, tickCount: last.tickCount + 1,
  }];
}

/** Build only past/current candles from the same deterministic underlying tick stream. */
export function buildSimulatedHistory(
  referencePrice: number, productKey: string, timeframe: Timeframe,
  now = Date.now(), limit = HISTORY_CANDLES
): MarketCandle[] {
  const seed = productSeed(productKey);
  const period = TIMEFRAMES[timeframe];
  const lastBucket = bucketStart(now, timeframe);
  const lastTick = tickStart(now);
  const out: MarketCandle[] = [];
  for (let start = lastBucket - (limit - 1) * period; start <= lastBucket; start += period) {
    const end = Math.min(start + period - TICK_INTERVAL, lastTick);
    const open = samplePriceWithSeed(referencePrice, seed, start);
    let high = open, low = open, close = open, tickCount = 0;
    for (let tm = start; tm <= end; tm += TICK_INTERVAL) {
      close = samplePriceWithSeed(referencePrice, seed, tm);
      high = Math.max(high, close);
      low = Math.min(low, close);
      tickCount++;
    }
    out.push({ time: start, open, high, low, close, tickCount });
  }
  return out;
}

export function advanceSimulatedHistory(
  candles: readonly MarketCandle[], referencePrice: number, productKey: string,
  timeframe: Timeframe, previousTick: number, now: number
): MarketCandle[] {
  const end = tickStart(now);
  if (end <= previousTick) return [...candles];
  // Recover from long background-tab throttling without replaying an unbounded interval.
  if (!candles.length || end - previousTick > 2_000 * TICK_INTERVAL) {
    return buildSimulatedHistory(referencePrice, productKey, timeframe, end);
  }
  let next = [...candles];
  for (let tm = previousTick + TICK_INTERVAL; tm <= end; tm += TICK_INTERVAL) {
    next = appendMarketTick(next, simulatedTick(referencePrice, productKey, tm), timeframe);
  }
  return next;
}

export function recentSimulatedTicks(referencePrice: number, key: string, now: number, count = 8): MarketTick[] {
  const latest = tickStart(now);
  return Array.from({ length: count }, (_, i) => simulatedTick(referencePrice, key, latest - i * TICK_INTERVAL));
}

export function formatCandleTime(time: number, timeframe: Timeframe): string {
  const date = new Date(time);
  if (timeframe === "1d") return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  if (timeframe === "4h" || timeframe === "1h") return date.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", timeZone: "UTC" });
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" });
}
