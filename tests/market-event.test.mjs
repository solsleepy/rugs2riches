import test from "node:test";
import assert from "node:assert/strict";
import { applyCrashDiscount, createCrashCandles, CRASH_DISCOUNT_PERCENT } from "../src/lib/market-event.ts";

test("event discount rounds the price in cents and is off unless activated", () => {
  assert.equal(CRASH_DISCOUNT_PERCENT, 20);
  assert.equal(applyCrashDiscount(61.19, false), 61.19);
  assert.equal(applyCrashDiscount(61.19, true), 48.95);
  assert.equal(applyCrashDiscount(30.71, true), 24.57);
});

test("event candle opens at the regular demo price and closes at the event price", () => {
  const before=61.19, after=48.95, now=1798414500000;
  const candles=createCrashCandles(before,after,now);
  assert.equal(candles.length,33);
  assert.equal(candles.at(-2).close,before);
  assert.deepEqual(candles.at(-1),{open:before,close:after,high:before,low:after,time:Math.floor(now/300000)*300000});
  assert.ok(candles.every(c=>c.high >= Math.max(c.open,c.close) && c.low <= Math.min(c.open,c.close)));
  assert.ok(candles.every((c,i)=>i===0||c.time>candles[i-1].time));
  assert.deepEqual(candles,createCrashCandles(before,after,now));
});
