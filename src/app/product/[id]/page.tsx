"use client";

import { useState, useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getProduct, getCurrentPrice } from "@/lib/products";
import { useBasket } from "@/components/BasketProvider";
import { isValidBasketSize, matchesBasketVariant } from "@/lib/basket";
import { StarButton } from "@/components/MarketShell";
import {
  TIMEFRAMES, TICK_INTERVAL, tickStart, buildSimulatedHistory, advanceSimulatedHistory,
  recentSimulatedTicks, formatCandleTime, type Timeframe, type MarketCandle, type MarketTick,
} from "@/lib/market-chart";

type Candle = MarketCandle & { review?: string; user?: string; reviewTime?: number };
type ReviewPopup = { user: string; review: string; time: number; candleTime: number; left: number; top: number; width: number; above: boolean };

let audioContext: AudioContext | undefined;

function playTone(freq: number, duration = 0.08, type: OscillatorType = "sine") {
  try {
    const AudioContextClass = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioContext || audioContext.state === "closed") audioContext = new AudioContextClass();
    const ctx = audioContext;
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {}
}

export default function ProductPage() {
  const params = useParams();
  const id = params.id as string;
  const product = getProduct(id);
  const { addItem, items } = useBasket();
  const [buyAmount, setBuyAmount] = useState("1");
  const [timeframe, setTimeframe] = useState<Timeframe>("5m");
  const [ticks, setTicks] = useState<MarketTick[]>([]);
  const [lastBasketAddition, setLastBasketAddition] = useState<{ quantity: number; total: number } | null>(null);
  const [selectedColor, setSelectedColor] = useState(product?.colors[0].name || "");
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [showReview, setShowReview] = useState<ReviewPopup | null>(null);
  const [exploding, setExploding] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [particleKey, setParticleKey] = useState(0);
  const burstTimerRef = useRef<number | null>(null);
  const followLiveRef = useRef(true);
  const shakeTimerRef = useRef<number | null>(null);
  const chartScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!product) return;
    setSelectedColor(product.colors[0].name);
    setSelectedSize(null);
    setBuyAmount("1");
    setShowReview(null);
    setLastBasketAddition(null);
    setExploding(false);
    setShaking(false);
    followLiveRef.current = true;
    return () => {
      if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current);
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    };
  }, [product]);

  const referencePrice = product ? getCurrentPrice(product) : 0;
  useEffect(() => {
    if (!product) return;
    const productKey = product.id;
    let lastTick = tickStart(Date.now());
    let history = buildSimulatedHistory(referencePrice, productKey, timeframe, lastTick);
    followLiveRef.current = true;
    setCandles(history);
    setTicks(recentSimulatedTicks(referencePrice, productKey, lastTick));
    const update = () => {
      const now = tickStart(Date.now());
      if (now <= lastTick) return;
      history = advanceSimulatedHistory(history, referencePrice, productKey, timeframe, lastTick, now);
      lastTick = now;
      setCandles(history);
      setTicks(recentSimulatedTicks(referencePrice, productKey, now));
    };
    const timer = window.setInterval(update, Math.min(TICK_INTERVAL, 1000));
    window.addEventListener("focus", update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, [product, timeframe, referencePrice]);

  useEffect(() => {
    const dismiss = () => setShowReview(null);
    window.addEventListener("resize", dismiss);
    return () => window.removeEventListener("resize", dismiss);
  }, []);

  // Follow the newest candle even when the history buffer is already full.
  const latestCandleTime = candles[candles.length - 1]?.time;
  useEffect(() => {
    const viewport = chartScrollRef.current;
    if (!viewport || !followLiveRef.current) return;
    const frame = requestAnimationFrame(() => { viewport.scrollLeft = viewport.scrollWidth; });
    return () => cancelAnimationFrame(frame);
  }, [latestCandleTime, timeframe, product?.id]);

  if (!product) return <div className="p-8">Product not found. <Link href="/shop">Back to shop</Link></div>;

  const currentPrice = referencePrice;
  const availableStock = Math.max(0, product.stock - product.sold);
  const parsedBuyAmount = Math.max(0, Math.floor(Number(buyAmount) || 0));
  const buyQty = Math.min(availableStock, parsedBuyAmount);
  const actualBuyTotal = Math.round(buyQty * currentPrice * 100) / 100;
  const variant = { productId: product.id, color: selectedColor, size: selectedSize };
  const sizeValid = isValidBasketSize(product.sizes, selectedSize);
  const inBasket = items.find((item) => matchesBasketVariant(item, variant));

  // Quantity changes the checkout quote, never the synthetic market price.
  const updateQuantity = (value: string) => {
    const nextQty = Math.min(availableStock, Math.max(0, Math.floor(Number(value) || 0)));
    setBuyAmount(value === "" ? "" : String(nextQty));
    if (nextQty !== buyQty) playTone(nextQty > 1 ? 440 + Math.min(nextQty, 30) * 30 : 320, 0.09, "triangle");
  };

  const returnToLive = () => {
    followLiveRef.current = true;
    const viewport = chartScrollRef.current;
    if (viewport) viewport.scrollLeft = viewport.scrollWidth;
  };

  const addToBasket = () => {
    if (buyQty < 1 || !sizeValid) return;
    addItem(variant, buyQty);
    setLastBasketAddition({ quantity: buyQty, total: actualBuyTotal });
    setShowReview(null);
    returnToLive();
    playTone(520, 0.15, "square");
    playTone(780, 0.12, "sine");
    playTone(1040, 0.1, "triangle");

    // Preserve the interactive purchase animation without inventing a paid trade.
    setExploding(true);
    setShaking(true);
    setParticleKey((k) => k + 1);
    if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current);
    if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    burstTimerRef.current = window.setTimeout(() => setExploding(false), 850);
    shakeTimerRef.current = window.setTimeout(() => setShaking(false), 350);
  };

  const displayCandles = candles;
  const latestTick = ticks[0];
  const simulatedMove = latestTick && currentPrice > 0 ? (latestTick.price / currentPrice - 1) * 100 : 0;
  const latest = displayCandles.at(-1);

  const paddedHigh = Math.max(...displayCandles.map((c) => Math.max(c.high, c.open, c.close)), currentPrice);
  const paddedLow = Math.min(...displayCandles.map((c) => Math.min(c.low, c.open, c.close)), currentPrice);
  const verticalPadding = Math.max((paddedHigh - paddedLow) * 0.08, currentPrice * 0.0005);
  const maxP = paddedHigh + verticalPadding;
  const minP = Math.max(0, paddedLow - verticalPadding);
  const range = maxP - minP || 1;
  const h = 340;
  const plot = { left: 66, right: 14, top: 20, bottom: 35 };
  const candleSpacing = 24;
  const w = Math.max(600, 24 + Math.max(0, displayCandles.length - 1) * candleSpacing + plot.right);
  const plotW = w - plot.right;
  const plotH = h - plot.top - plot.bottom;
  const lastIndex = displayCandles.length - 1;
  const candleX = (i: number) => 10 + i * candleSpacing;
  const priceY = (price: number) => plot.top + plotH - ((price - minP) / range) * plotH;
  const lastCandleX = lastIndex >= 0 ? candleX(lastIndex) : plotW / 2;
  const lastCandleY = lastIndex >= 0 ? priceY((displayCandles[lastIndex].open + displayCandles[lastIndex].close) / 2) : plot.top + plotH / 2;
  const priceTicks = Array.from({ length: 7 }, (_, i) => minP + (range * i) / 6);
  const timeTicks = displayCandles.filter((_, i) => i === lastIndex || (i % 6 === 0 && lastIndex - i >= 3));

  const openReview = (candle: Candle, marker: SVGGElement) => {
    const viewport = chartScrollRef.current;
    if (!viewport || !candle.user || !candle.review) return;
    const bounds = viewport.getBoundingClientRect();
    const anchor = marker.getBoundingClientRect();
    const x = anchor.left + anchor.width / 2 - bounds.left;
    const y = anchor.top + anchor.height / 2 - bounds.top;
    const width = Math.min(232, viewport.clientWidth - 12);
    if (width <= 0) return;
    const preferredLeft = x + 14 + width <= viewport.clientWidth - 6 ? x + 14 : x - width - 14;
    const left = Math.max(6, Math.min(viewport.clientWidth - width - 6, preferredLeft));
    const above = y + 14 + 112 > plot.top + plotH;
    setShowReview({ user: candle.user, review: candle.review, time: candle.reviewTime ?? candle.time, candleTime: candle.time, left, top: y + (above ? -14 : 14), width, above });
  };

  return (
    <div className={`mx-auto min-h-screen max-w-[1700px] p-4 md:p-8 ${shaking ? "shake" : ""}`}>
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(230px,1fr)_minmax(0,3fr)]">
        <div className="grid min-w-0 items-start gap-4 sm:grid-cols-[minmax(0,240px)_minmax(0,1fr)] sm:gap-6 xl:block">
          <div className="relative w-full aspect-square max-w-md rough-border overflow-hidden r2r-product-backlight">
            <Image src={product.image} alt={product.name} fill className="object-contain p-4" unoptimized />
          </div>
          <div className="min-w-0 xl:mt-4">
            <p className="mt-2 opacity-80">{product.description}</p>
            <div className="mt-4 flex gap-2">
              {product.colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  aria-label={c.name}
                  aria-pressed={selectedColor === c.name}
                  onClick={() => setSelectedColor(c.name)}
                  className={`w-8 h-8 rounded-full border-2 ${selectedColor === c.name ? "border-green-400" : "border-white/30"}`}
                  style={{ background: c.hex }}
                />
              ))}
            </div>
            {product.sizes && product.sizes.length > 0 && (
              <div className="mt-4">
                <div className="text-sm opacity-70 mb-1">Size {selectedSize ? `· ${selectedSize}` : "· Choose a size"}</div>
                <div className="flex gap-2 flex-wrap">
                  {product.sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={selectedSize === s}
                      onClick={() => setSelectedSize(s)}
                      className={`px-3 py-1 text-sm rough-border ${selectedSize === s ? "bg-green-500/30 text-green-400" : ""}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0">
          <div className="terminal-bg rough-border relative min-w-0 p-3 sm:p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-[150px] flex-1 items-center gap-2">
                <h1 className="min-w-0 text-2xl font-bold leading-tight sm:text-3xl">{product.name}</h1>
                <StarButton productId={product.id} />
              </div>
              <div className="flex shrink-0 items-end gap-5">
                <div>
                  <div className="text-xs opacity-70">Catalogue price</div>
                  <div className="text-3xl font-bold text-green-400 tabular-nums">${currentPrice.toFixed(2)}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs opacity-70">Stock</div>
                  <div>{product.stock - product.sold} / {product.stock}</div>
                </div>
              </div>
            </div>

            <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1fr)_minmax(220px,250px)] md:items-stretch">
              <div className="chart-module min-w-0">
                <div className="chart-controls">
                  <div className="chart-timeframes" role="group" aria-label="Chart timeframe">
                    {(Object.keys(TIMEFRAMES) as Timeframe[]).map((option) => (
                      <button key={option} type="button" aria-pressed={timeframe === option}
                        onClick={() => { followLiveRef.current = true; setShowReview(null); setTimeframe(option); }}
                        title={`Each candle represents ${option === "1d" ? "1 day" : option === "4h" ? "4 hours" : option === "1h" ? "1 hour" : option === "5m" ? "5 minutes" : "1 minute"}`}>{option}</button>
                    ))}
                  </div>
                  <div className="chart-stream-label"><i aria-hidden="true"/> SIMULATION <button type="button" onClick={returnToLive} aria-label="Return to latest candle">LIVE ↗</button></div>
                </div>
                <div className="chart-market-summary">
                  <span>SIMULATED MARK <strong data-testid="simulation-mark">${(latestTick?.price ?? currentPrice).toFixed(2)}</strong>
                    <b className={simulatedMove >= 0 ? "market-up" : "market-down"}>{simulatedMove >= 0 ? "+" : ""}{simulatedMove.toFixed(2)}%</b>
                  </span>
                  <span>CATALOGUE <strong data-testid="catalogue-price">${currentPrice.toFixed(2)}</strong></span>
                </div>
                <div className="chart-ohlc" aria-label="Latest simulated candle statistics">
                  <span>O <b>{latest?.open.toFixed(2) ?? "—"}</b></span><span>H <b>{latest?.high.toFixed(2) ?? "—"}</b></span>
                  <span>L <b>{latest?.low.toFixed(2) ?? "—"}</b></span><span>C <b>{latest?.close.toFixed(2) ?? "—"}</b></span>
                  <span>TICKS <b data-testid="candle-ticks">{latest?.tickCount ?? 0}</b></span>
                </div>
                <div className="chart-frame" onDoubleClick={returnToLive}>
                <svg className="chart-price-axis" width={plot.left} height={h} viewBox={`0 0 ${plot.left} ${h}`} preserveAspectRatio="none" aria-hidden="true">
                  <rect x="0" y="0" width={plot.left} height={h} fill="#0a100c" />
                  {priceTicks.map((tick, i) => {
                    const y = priceY(tick);
                    return <g key={`fixed-price-${i}`}>
                      <line x1="0" y1={y} x2={plot.left} y2={y} stroke="rgba(220,235,225,0.12)" strokeDasharray="3 5" />
                      <text x={plot.left - 8} y={y + 3} textAnchor="end" fill="#a6b2aa" fontSize="10" fontFamily="monospace">{`${tick.toFixed(2)}`}</text>
                    </g>;
                  })}
                  <text x="7" y="13" fill="#00ff88" fontSize="9" fontFamily="monospace">USD</text>
                </svg>
                <div className="relative min-w-0 overflow-hidden" onClick={() => setShowReview(null)} onMouseLeave={() => setShowReview(null)}>
                  <div ref={chartScrollRef} className="chart-plot-viewport" onScroll={() => { setShowReview(null); const viewport = chartScrollRef.current; if (viewport) followLiveRef.current = viewport.scrollWidth - viewport.scrollLeft - viewport.clientWidth < 32; }}>
                    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} className="block" role="img" aria-label={`Simulated ${timeframe} candlestick price history, UTC`} data-timeframe={timeframe}>
                      <defs><clipPath id="chart-plot-clip"><rect x="0" y={plot.top} width={plotW} height={plotH} /></clipPath></defs>
                      <rect x="0" y={plot.top} width={plotW} height={plotH} fill="rgba(255,255,255,0.012)" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
                      {priceTicks.map((tick, i) => {
                        const y = priceY(tick);
                        return <line key={`grid-price-${i}`} x1="0" y1={y} x2={plotW} y2={y} stroke="rgba(220,235,225,0.13)" strokeDasharray="3 5" />;
                      })}
                      {timeTicks.map((c) => {
                        const candleIndex = displayCandles.indexOf(c);
                        const x = candleX(candleIndex);
                        const label = formatCandleTime(c.time, timeframe);
                        return <g key={`time-${candleIndex}`}>
                          <line x1={x} y1={plot.top} x2={x} y2={plot.top + plotH} stroke="rgba(220,235,225,0.075)" strokeDasharray="2 6" />
                          <text x={Math.max(24, Math.min(plotW - 24, x))} y={h - 12} textAnchor="middle" fill="#a6b2aa" fontSize="11" fontFamily="monospace">{label}</text>
                        </g>;
                      })}
                      <g clipPath="url(#chart-plot-clip)">
                        <line x1="0" x2={plotW} y1={priceY(currentPrice)} y2={priceY(currentPrice)} stroke="#b3c2b9" strokeOpacity=".57" strokeDasharray="5 6" />
                        <text x="6" y={priceY(currentPrice)-5} fontSize="9" fill="#b3c2b9">CATALOGUE</text>
                        {displayCandles.map((c, i) => {
                          const isLast = i === displayCandles.length - 1;
                          const x = candleX(i);
                          const yOpen = priceY(c.open);
                          const yClose = priceY(c.close);
                          const yHigh = priceY(Math.max(c.high, c.open, c.close));
                          const yLow = priceY(Math.min(c.low, c.open, c.close));
                          const isGreen = c.close >= c.open;
                          const candleH = Math.max(Math.abs(yClose - yOpen), 3);
                          const yBody = Math.min(yOpen, yClose);
                          return <g key={isLast ? `${c.time}-${particleKey}` : c.time} className={isLast && exploding ? "candle-explode" : ""} data-candle-time={c.time}>
                            <line x1={x} y1={yHigh} x2={x} y2={yLow} stroke={isGreen ? "#00ff88" : "#ff4563"} strokeWidth={isLast && exploding ? 5 : 2} strokeLinecap="round" />
                            <rect x={x - 8} y={yBody} width="16" height={candleH} fill={isGreen ? (exploding && isLast ? "#aaffcc" : "#00ff88") : "#ff4563"} stroke={isGreen ? "#00cc66" : "#d52d4d"} strokeWidth={exploding && isLast ? 3 : 1.2} rx="1.5" />
                            {c.user && c.review && (!isLast || !exploding) && <g
                              role="button"
                              tabIndex={0}
                              aria-label={`Review by ${c.user}: ${c.review}`}
                              aria-describedby={showReview?.candleTime === c.time ? "chart-review-tooltip" : undefined}
                              className="cursor-pointer"
                              onMouseEnter={(event) => openReview(c, event.currentTarget)}
                              onMouseLeave={() => setShowReview(null)}
                              onFocus={(event) => openReview(c, event.currentTarget)}
                              onBlur={() => setShowReview(null)}
                              onClick={(event) => { event.stopPropagation(); openReview(c, event.currentTarget); }}
                              onKeyDown={(event) => {
                                if (event.key === "Escape") setShowReview(null);
                                if (event.key === "Enter" || event.key === " ") {
                                  event.preventDefault();
                                  openReview(c, event.currentTarget);
                                }
                              }}
                            >
                              <circle cx={x} cy={Math.max(plot.top + 9, yHigh - 12)} r="8" fill="#222c26" stroke="#8fbcaa" strokeWidth="1" />
                              <text x={x} y={Math.max(plot.top + 9, yHigh - 12) + 3} textAnchor="middle" fontSize="8" fontWeight="700" fill="#e0eee6" pointerEvents="none">{c.user[0]?.toUpperCase()}</text>
                            </g>}
                          </g>;
                        })}
                        {exploding && Array.from({ length: 14 }).map((_, pi) => {
                          const angle = (pi / 14) * Math.PI * 2;
                          const distance = 34 + (pi % 4) * 13;
                          const style = {
                            "--tx": `${Math.cos(angle) * distance}px`,
                            "--ty": `${Math.sin(angle) * distance - 24}px`,
                            animationDelay: `${pi * 0.018}s`,
                          } as CSSProperties;
                          return <circle key={`${particleKey}-${pi}`} cx={lastCandleX} cy={lastCandleY} r={pi % 3 === 0 ? 3.5 : 2.5} className="chart-particle" style={style} />;
                        })}
                      </g>
                    </svg>
                  </div>
                  {showReview && (
                    <div
                      id="chart-review-tooltip"
                      role="tooltip"
                      className="pointer-events-none absolute z-10 overflow-hidden rounded-md border border-white/15 bg-[#141b17] p-2.5 shadow-xl"
                      style={{ left: showReview.left, top: showReview.top, width: showReview.width, maxHeight: 112, transform: showReview.above ? "translateY(-100%)" : undefined }}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#43806a] bg-[#233c31] text-[11px] font-bold text-[#b9eed3]">
                          {showReview.user[0]?.toUpperCase()}
                        </div>
                        <span className="min-w-0 flex-1 truncate text-[11px] font-bold text-[#e6eee9]">{showReview.user}</span>
                        <time className="shrink-0 font-mono text-[10px] text-[#8b9d93]">{new Date(showReview.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>
                      </div>
                      <p className="mt-2 break-words text-[12px] leading-[1.4] text-[#e0e8e3]">{showReview.review}</p>
                    </div>
                  )}
                </div>
                <div className="chart-axis-hint" style={{ position: "static", width: "100%", minWidth: 0 }}>UTC · SCROLL FOR HISTORY <span>DOUBLE-CLICK TO RETURN TO LIVE</span></div>
                </div>
              </div>

              <div className="trade-ticket min-w-0 flex flex-col">
                <div className="trade-ticket-tabs">
                  <span className="active">BUY</span>
                  <span className="inactive">SELL</span>
                  <span className="ticket-chevron">⌄</span>
                </div>
                <div className="trade-ticket-label">MARKET <span>PRODUCT PURCHASE</span></div>
                <label className="trade-amount-label" htmlFor="buy-amount">
                  <span>QUANTITY</span>
                  <input
                    id="buy-amount"
                    type="number"
                    min="0"
                    max={availableStock}
                    step="1"
                    value={buyAmount}
                    onChange={(event) => updateQuantity(event.target.value)}
                    aria-label="Quantity of units to purchase"
                  />
                </label>
                <div className="trade-quick-amounts" style={{ gridTemplateColumns: "minmax(30px, .7fr) repeat(2, minmax(0, 1fr)) minmax(30px, .7fr)" }}>
                  <button type="button" aria-label="Decrease quantity by one" title="Decrease quantity" disabled={buyQty <= 1} onClick={() => updateQuantity(String(buyQty - 1))} style={{ fontSize: 18, opacity: buyQty <= 1 ? 0.4 : 1 }}>↓</button>
                  {[1, 2].map((amount) => (
                    <button type="button" key={amount} disabled={availableStock < amount} aria-pressed={buyQty === amount} onClick={() => updateQuantity(String(amount))} style={buyQty === amount ? { color: "#2bdbab", background: "rgba(43,219,171,.10)" } : undefined}>{amount} {amount === 1 ? "UNIT" : "UNITS"}</button>
                  ))}
                  <button type="button" aria-label="Increase quantity by one" title="Increase quantity" disabled={buyQty >= availableStock} onClick={() => updateQuantity(String(buyQty + 1))} style={{ fontSize: 18, opacity: buyQty >= availableStock ? 0.4 : 1 }}>↑</button>
                </div>
                <div className="trade-estimate">
                  <span>SELECTED <b>{buyQty} {buyQty === 1 ? "UNIT" : "UNITS"}</b></span>
                  <span>UNIT PRICE <b>${currentPrice.toFixed(2)}</b></span>
                  <span>STOCK <b>{product.stock - product.sold}</b></span>
                </div>
                <button
                  onClick={addToBasket}
                  disabled={!sizeValid || parsedBuyAmount < 1 || buyQty < 1 || product.stock - product.sold <= 0}
                  className="trade-buy-button mt-auto"
                  style={{ flexDirection: "column", gap: 4, padding: "10px 12px" }}
                >
                  <span style={{ font: "inherit", textAlign: "center" }}>{!sizeValid ? "SELECT A SIZE" : inBasket ? "ADD MORE TO BASKET" : "BUY " + product.name.toUpperCase()}</span>
                  <span style={{ fontSize: 12, whiteSpace: "nowrap" }}>${actualBuyTotal.toFixed(2)}</span>
                </button>
                <p className="trade-ticket-note">The quantity changes your quote, not the simulated price.</p>
              </div>
            </div>
          </div>

          <section className="transaction-panel mt-5" aria-label="Illustrative market activity">
            <div className="transaction-heading">
              <div><span className="eyebrow">SIMULATED ORDER FLOW</span><h3>Market activity</h3></div>
              <span className="transaction-live"><i /> DEMO FEED</span>
            </div>
            <div className="transaction-list">
              {ticks.map((tick) => (
                <div className="transaction-row" key={tick.time} data-testid="simulated-tick">
                  <span className={`simulated-side ${tick.side === "buy" ? "market-up" : "market-down"}`}>SIM {tick.side.toUpperCase()}</span>
                  <strong>{tick.quantity} × ${tick.price.toFixed(2)}</strong>
                  <time>{new Date(tick.time).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: "UTC" })}</time>
                </div>
              ))}
            </div>
            {lastBasketAddition && <p className="chart-basket-message" role="status">Added to your demo basket: {lastBasketAddition.quantity} {lastBasketAddition.quantity === 1 ? "unit" : "units"} · ${lastBasketAddition.total.toFixed(2)}. No order has been placed.</p>}
            <p className="transaction-disclaimer">Illustrative buy/sell ticks, not actual purchases, resales or stock movement. The catalogue price is the checkout price.</p>
          </section>
          <p className="mt-2 text-sm opacity-60">
            Demo catalogue pricing is separate from simulated chart activity. Paid-order data is not connected yet.
          </p>
        </div>
      </div>
    </div>
  );
}
