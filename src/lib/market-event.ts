/** Shared storefront event settings. This version is a demonstration only. */
export const CRASH_DISCOUNT_PERCENT = 20;
export const MARKET_CRASH_ACTIVE = process.env.NEXT_PUBLIC_R2R_MARKET_CRASH === "demo";

export function applyCrashDiscount(price: number, active = MARKET_CRASH_ACTIVE): number {
  const cents = Math.round(price * 100);
  return active ? Math.round(cents * (100 - CRASH_DISCOUNT_PERCENT) / 100) / 100 : cents / 100;
}

export type MarketCandle = { open: number; close: number; high: number; low: number; time: number };

/** An explicitly illustrative history ending at the actual demo event price. */
export function createCrashCandles(before: number, after: number, now: number): MarketCandle[] {
  const interval = 5 * 60 * 1000;
  const eventTime = Math.floor(now / interval) * interval;
  const candles: MarketCandle[] = [];
  let previous = before * .981;
  let seed = (Math.round(before * 100) + 1) >>> 0;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 32; i++) {
    const target = before * (.985 + i * .00048);
    const close = i === 31 ? before : Math.max(before * .955, target + (random() - .5) * before * .026);
    const wick = before * (.002 + random() * .004);
    candles.push({
      open: previous,
      close,
      high: Math.max(previous, close) + wick,
      low: Math.min(previous, close) - wick,
      time: eventTime - (32 - i) * interval,
    });
    previous = close;
  }
  candles.push({ open: before, close: after, high: before, low: after, time: eventTime });
  return candles;
}
