import test from "node:test";
import assert from "node:assert/strict";
import {
  TIMEFRAMES, TICK_INTERVAL, MAX_SIMULATED_DEVIATION, bucketStart, tickStart,
  simulatedTick, buildSimulatedHistory, advanceSimulatedHistory, appendMarketTick,
} from "../src/lib/market-chart.ts";

const anchor=61.19, product="r2r-hoodie";
const now=Date.UTC(2026, 11, 27, 21, 43, 19);
test("timeframes are UTC buckets of the requested lengths, with no future candles",()=>{
  assert.deepEqual(Object.values(TIMEFRAMES),[60000,300000,3600000,14400000,86400000]);
  for(const tf of Object.keys(TIMEFRAMES)){
    const bars=buildSimulatedHistory(anchor,product,tf,now,8);
    assert.equal(bars.length,8);
    assert.equal(bars.at(-1).time,bucketStart(now,tf));
    assert.equal(bars.at(-1).close,simulatedTick(anchor,product,now).price);
    assert.ok(bars.every((b,i)=>!i||b.time-bars[i-1].time===TIMEFRAMES[tf]));
    assert.ok(bars.every(b=>b.high>=Math.max(b.open,b.close)&&b.low<=Math.min(b.open,b.close)));
    assert.ok(bars.every(b=>b.high<=anchor*(1+MAX_SIMULATED_DEVIATION)+.0001 && b.low>=anchor*(1-MAX_SIMULATED_DEVIATION)-.0001));
    assert.ok((Math.max(...bars.map(b=>b.high))-Math.min(...bars.map(b=>b.low)))/anchor<.01);
  }
});
test("5m bars aggregate the same underlying 1m ticks",()=>{
  const t=Date.UTC(2026,11,27,21,44,59);
  const minutes=buildSimulatedHistory(anchor,product,"1m",t,5);
  const five=buildSimulatedHistory(anchor,product,"5m",t,1)[0];
  assert.equal(five.open,minutes[0].open);
  assert.equal(five.close,minutes.at(-1).close);
  assert.equal(five.high,Math.max(...minutes.map(b=>b.high)));
  assert.equal(five.low,Math.min(...minutes.map(b=>b.low)));
  assert.equal(five.tickCount,minutes.reduce((sum,b)=>sum+b.tickCount,0));
});
test("live ticks update the same candle then create the next candle precisely on the boundary",()=>{
  const t=Date.UTC(2026,11,27,21,43,52);
  let candles=buildSimulatedHistory(anchor,product,"1m",t);
  const first=candles.at(-1);
  candles=advanceSimulatedHistory(candles,anchor,product,"1m",tickStart(t),t+TICK_INTERVAL);
  assert.equal(candles.at(-1).time,first.time);
  assert.equal(candles.at(-1).tickCount,first.tickCount+1);
  candles=advanceSimulatedHistory(candles,anchor,product,"1m",tickStart(t+TICK_INTERVAL),t+2*TICK_INTERVAL);
  assert.equal(candles.at(-1).time,first.time+60000);
  assert.equal(candles.at(-1).tickCount,1);
});
test("a future genuine price tick can be aggregated separately while simulated ticks remain bounded",()=>{
  const bars=buildSimulatedHistory(anchor,product,"1m",now);
  const real={time:tickStart(now)+TICK_INTERVAL,price:anchor*1.1,quantity:1,side:"buy",source:"paid-order"};
  const result=appendMarketTick(bars,real,"1m");
  assert.equal(result.at(-1).close,real.price);
  assert.ok(result.at(-1).high>=real.price);
  assert.equal(simulatedTick(anchor, product,now).source,"simulation");
});
