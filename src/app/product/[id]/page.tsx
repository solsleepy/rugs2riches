"use client";

import { useState, useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { getProduct, getCurrentPrice, getPreEventPrice } from "@/lib/products";
import { useBasket } from "@/components/BasketProvider";
import { isValidBasketSize, matchesBasketVariant } from "@/lib/basket";
import { StarButton } from "@/components/MarketShell";
import ProductGallery from "@/components/ProductGallery";
import { MARKET_CRASH_ACTIVE, CRASH_DISCOUNT_PERCENT, createCrashCandles } from "@/lib/market-event";

type Candle = { open: number; close: number; high: number; low: number; time: number; review?: string; user?: string; reviewTime?: number };
type Transaction = { id: number; buyer: string; amount: number; time: number };
type ReviewPopup = { user: string; review: string; time: number; candleTime: number; left: number; top: number; width: number; above: boolean };

function generateCandles(base: number, sold: number): Candle[] {
  const candles: Candle[] = [];
  let price = base * 0.95;
  for (let i = 0; i < 36; i++) {
    const change = (Math.random() - 0.4) * base * 0.02;
    const open = price;
    const close = Math.max(base * 0.8, price + change);
    const high = Math.max(open, close) * 1.01;
    const low = Math.min(open, close) * 0.99;
    candles.push({ open, close, high, low, time: Date.now() - (35 - i) * 5 * 60 * 1000 });
    price = close;
  }
  for (let i = 0; i < Math.min(sold, 4); i++) {
    const last = candles[candles.length - 1];
    const close = last.close * 1.005;
    candles.push({
      open: last.close,
      close,
      high: close * 1.005,
      low: last.close * 0.998,
      time: last.time + 5 * 60 * 1000,
      review: ["Great quality!", "Chart is pumping!", "Love the rough print"][i % 3],
      user: ["trader1", "diamondhands", "rugpuller"][i % 3],
    });
  }
  return candles;
}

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

function sineEase(t: number) {
  return 0.5 - 0.5 * Math.cos(Math.PI * t);
}

// The illustrative candle impact grows with both units and share of total stock.
// Sublinear unit growth keeps large purchases dramatic without runaway spikes.
function purchaseImpact(quantity: number, totalStock: number) {
  const units = Math.max(0, quantity);
  const stockShare = Math.min(1, units / Math.max(1, totalStock));
  return 0.01 * Math.pow(units, 0.65) + 0.1 * stockShare;
}

export default function ProductPage() {
  const params = useParams();
  const id = params.id as string;
  const product = getProduct(id);
  const { addItem, items } = useBasket();
  const [buyAmount, setBuyAmount] = useState("1");
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const now = Date.now();
    if (MARKET_CRASH_ACTIVE) return [];
    return [
      { id: 1, buyer: "chartwhale", amount: 150, time: now - 2 * 60000 },
      { id: 2, buyer: "green_candle", amount: 50, time: now - 8 * 60000 },
      { id: 3, buyer: "diamondhands", amount: 100, time: now - 17 * 60000 },
      { id: 4, buyer: "market_maker", amount: 25, time: now - 31 * 60000 },
    ];
  });
  const [clock, setClock] = useState(Date.now());
  const [selectedColor, setSelectedColor] = useState(product?.colors[0].name || "");
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [crashProgress, setCrashProgress] = useState(1);
  const [showReview, setShowReview] = useState<ReviewPopup | null>(null);
  const [animatedBoost, setAnimatedBoost] = useState(1);
  const [pumpBoost, setPumpBoost] = useState(0);
  const [exploding, setExploding] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [particleKey, setParticleKey] = useState(0);
  const animRef = useRef<number | null>(null);
  const pumpAnimRef = useRef<number | null>(null);
  const previewBoostRef = useRef(1);
  const shakeTimerRef = useRef<number | null>(null);
  const chartScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (product) {
      setCandles(MARKET_CRASH_ACTIVE
        ? createCrashCandles(getPreEventPrice(product), getCurrentPrice(product), Date.now())
        : generateCandles(product.basePrice, product.sold));
      setSelectedColor(product.colors[0].name);
      setSelectedSize(null);
      setBuyAmount("1");
      setShowReview(null);
      previewBoostRef.current = 1;
      setAnimatedBoost(1);
      setPumpBoost(0);
      setExploding(false);
      setShaking(false);
    }
    return () => {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
      if (pumpAnimRef.current !== null) cancelAnimationFrame(pumpAnimRef.current);
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    };
  }, [product]);

  useEffect(() => {
    if (!MARKET_CRASH_ACTIVE || !product) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCrashProgress(1);
      return;
    }
    setCrashProgress(0);
    const start = performance.now();
    let frame = 0;
    const animate = (now: number) => {
      const t = Math.min(1, (now - start) / 1600);
      setCrashProgress(1 - Math.pow(1-t, 3));
      if (t < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [product]);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const dismiss = () => setShowReview(null);
    window.addEventListener("resize", dismiss);
    return () => window.removeEventListener("resize", dismiss);
  }, []);

  // Follow the newest candle even when the history buffer is already full.
  const latestCandleTime = candles[candles.length - 1]?.time;
  useEffect(() => {
    const viewport = chartScrollRef.current;
    if (!viewport) return;
    const frame = requestAnimationFrame(() => { viewport.scrollLeft = viewport.scrollWidth; });
    return () => cancelAnimationFrame(frame);
  }, [latestCandleTime]);

  if (!product) return <div className="p-8">Product not found. <Link href="/shop">Back to shop</Link></div>;

  const currentPrice = getCurrentPrice(product);
  const availableStock = Math.max(0, product.stock - product.sold);
  const parsedBuyAmount = Math.max(0, Math.floor(Number(buyAmount) || 0));
  const buyQty = Math.min(availableStock, parsedBuyAmount);
  const actualBuyTotal = Math.round(buyQty * currentPrice * 100) / 100;
  const variant = { productId: product.id, color: selectedColor, size: selectedSize };
  const sizeValid = isValidBasketSize(product.sizes, selectedSize);
  const inBasket = items.find((item) => matchesBasketVariant(item, variant));

  // Every quantity control drives the same reversible, pre-purchase candle preview.
  const updateQuantity = (value: string) => {
    const nextQty = Math.min(availableStock, Math.max(0, Math.floor(Number(value) || 0)));
    setBuyAmount(value === "" ? "" : String(nextQty));
    if (nextQty === buyQty || MARKET_CRASH_ACTIVE) return;

    playTone(nextQty > 1 ? 440 + Math.min(nextQty, 30) * 30 : 320, 0.09, "triangle");
    if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    const from = previewBoostRef.current;
    const previewLift = Math.max(0, purchaseImpact(nextQty, product.stock) - purchaseImpact(1, product.stock));
    const to = 1 + previewLift * 0.8;
    const start = performance.now();
    const animate = (now: number) => {
      const progress = Math.min(1, (now - start) / 420);
      const boost = from + (to - from) * sineEase(progress);
      previewBoostRef.current = boost;
      setAnimatedBoost(boost);
      if (progress < 1) animRef.current = requestAnimationFrame(animate);
      else animRef.current = null;
    };
    animRef.current = requestAnimationFrame(animate);

    // Keep the interactive preview visible, without moving the fixed price axis.
    const viewport = chartScrollRef.current;
    if (viewport) viewport.scrollLeft = viewport.scrollWidth;
  };

  const addToBasket = () => {
    if (buyQty < 1 || !sizeValid) return;
    setShowReview(null);
    const viewport = chartScrollRef.current;
    if (viewport) viewport.scrollLeft = viewport.scrollWidth;
    if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    animRef.current = null;
    previewBoostRef.current = 1;
    setAnimatedBoost(1);
    addItem(variant, buyQty);
    const purchaseTime = Date.now();
    setTransactions((prev) => [{ id: purchaseTime, buyer: MARKET_CRASH_ACTIVE ? "Demo basket addition" : "you", amount: actualBuyTotal, time: purchaseTime }, ...prev].slice(0, 12));
    // Event price is held fixed in this demo: adding to a basket is not a paid trade.
    if (MARKET_CRASH_ACTIVE) {
      setShaking(true);
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShaking(false), 350);
      return;
    }
    playTone(520, 0.15, "square");
    playTone(780, 0.12, "sine");
    playTone(1040, 0.1, "triangle");

    setExploding(true);
    setShaking(true);
    setParticleKey((k) => k + 1);

    const nominalImpact = purchaseImpact(buyQty, product.stock);
    const peak = nominalImpact * (0.88 + Math.random() * 0.24);
    const settledLift = peak * (0.78 + Math.random() * 0.12);
    const lowerWick = Math.min(0.003, peak * (0.1 + Math.random() * 0.08));
    // Keep the current candle and store its settled close and highest wick.
    // The animation supplies only the temporary difference above its close.
    const peakOvershoot = (1 + peak) / (1 + settledLift) - 1;
    setPumpBoost(peakOvershoot);

    if (pumpAnimRef.current !== null) cancelAnimationFrame(pumpAnimRef.current);
    const start = performance.now();
    const settle = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start - 180) / 1470));
      setPumpBoost(peakOvershoot * (1 - sineEase(progress)));
      if (progress < 1) pumpAnimRef.current = requestAnimationFrame(settle);
      else {
        pumpAnimRef.current = null;
        setExploding(false);
      }
    };
    pumpAnimRef.current = requestAnimationFrame(settle);

    if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = window.setTimeout(() => setShaking(false), 350);

    setCandles((prev) => {
      const last = prev[prev.length - 1];
      if (!last) return prev;
      // A buy is an update to the live candle, not a new time interval.
      // Keep its opening price, timestamp and prior extremes intact.
      const next: Candle = {
        ...last,
        close: last.close * (1 + settledLift),
        high: Math.max(last.high, last.close * (1 + peak)),
        low: Math.min(last.low, last.close * (1 - lowerWick)),
        review: "You just bought this!",
        user: "you",
        reviewTime: purchaseTime,
      };
      return [...prev.slice(0, -1), next];
    });
  };

  const displayCandles = candles.map((c, i) => {
    if (i !== candles.length - 1) return c;
    if (MARKET_CRASH_ACTIVE) {
      const close = c.open + (c.close - c.open) * crashProgress;
      return { ...c, close, high: c.open, low: close };
    }
    const baseClose = c.close * animatedBoost;
    const finalClose = baseClose * (1 + pumpBoost);
    return {
      ...c,
      close: finalClose,
      high: Math.max(c.high, finalClose),
    };
  });

  const paddedHigh = Math.max(...displayCandles.map((c) => Math.max(c.high, c.open, c.close)), currentPrice);
  const paddedLow = Math.min(...displayCandles.map((c) => Math.min(c.low, c.open, c.close)), currentPrice);
  const verticalPadding = Math.max((paddedHigh - paddedLow) * 0.08, currentPrice * 0.005);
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
          <ProductGallery key={product.id} productName={product.name} images={product.images} showViewSelector={product.id === "iphone-case"} />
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
                  <div className="text-xs opacity-70">{MARKET_CRASH_ACTIVE ? "Crash price" : "Price"}</div>
                  <div className="text-3xl font-bold text-green-400 tabular-nums">${currentPrice.toFixed(2)}</div>
                  {MARKET_CRASH_ACTIVE && <div className="crash-product-price"><del>${getPreEventPrice(product).toFixed(2)}</del><span>−{CRASH_DISCOUNT_PERCENT}%</span></div>}
                </div>
                <div className="text-right">
                  <div className="text-xs opacity-70">{MARKET_CRASH_ACTIVE ? "Demo stock" : "Stock"}</div>
                  <div>{product.stock - product.sold} / {product.stock}</div>
                </div>
              </div>
            </div>

            {MARKET_CRASH_ACTIVE && <div className="crash-chart-heading"><span><i/> MARKET CRASH / SIMULATED PRICE HISTORY</span><strong>−{CRASH_DISCOUNT_PERCENT}% EVENT PRICE</strong></div>}
            <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1fr)_minmax(220px,250px)] md:items-stretch">
              <div className="chart-frame" onDoubleClick={() => {
                const viewport = chartScrollRef.current;
                if (viewport) viewport.scrollTo({ left: viewport.scrollWidth, behavior: "smooth" });
              }}>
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
                  <div ref={chartScrollRef} className="chart-plot-viewport" onScroll={() => setShowReview(null)}>
                    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} className="block" role="img" aria-label={MARKET_CRASH_ACTIVE ? "Demonstration candlestick history showing the market crash" : "Scrollable candlestick price history"}>
                      <defs><clipPath id="chart-plot-clip"><rect x="0" y={plot.top} width={plotW} height={plotH} /></clipPath></defs>
                      <rect x="0" y={plot.top} width={plotW} height={plotH} fill="rgba(255,255,255,0.012)" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
                      {priceTicks.map((tick, i) => {
                        const y = priceY(tick);
                        return <line key={`grid-price-${i}`} x1="0" y1={y} x2={plotW} y2={y} stroke="rgba(220,235,225,0.13)" strokeDasharray="3 5" />;
                      })}
                      {timeTicks.map((c) => {
                        const candleIndex = displayCandles.indexOf(c);
                        const x = candleX(candleIndex);
                        const label = new Date(c.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                        return <g key={`time-${candleIndex}`}>
                          <line x1={x} y1={plot.top} x2={x} y2={plot.top + plotH} stroke="rgba(220,235,225,0.075)" strokeDasharray="2 6" />
                          <text x={Math.max(24, Math.min(plotW - 24, x))} y={h - 12} textAnchor="middle" fill="#a6b2aa" fontSize="11" fontFamily="monospace">{label}</text>
                        </g>;
                      })}
                      <g clipPath="url(#chart-plot-clip)">
                        {displayCandles.map((c, i) => {
                          const isLast = i === displayCandles.length - 1;
                          const x = candleX(i);
                          const yOpen = priceY(c.open);
                          const yClose = priceY(c.close);
                          const yHigh = priceY(Math.max(c.high, c.open, c.close));
                          const yLow = priceY(Math.min(c.low, c.open, c.close));
                          const isCrashCandle = MARKET_CRASH_ACTIVE && isLast;
                          const isGreen = !isCrashCandle && c.close >= c.open;
                          const candleH = Math.max(Math.abs(yClose - yOpen), 3);
                          const yBody = Math.min(yOpen, yClose);
                          return <g key={isLast ? `${c.time}-${particleKey}` : c.time} className={isCrashCandle ? "crash-event-candle" : isLast && exploding ? "candle-explode" : ""} data-crash-candle={isCrashCandle ? "true" : undefined}>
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
                <div className="chart-axis-hint" style={{ position: "static", width: "100%", minWidth: 0 }}>SCROLL INSIDE CHART TO EXPLORE HISTORY <span>DOUBLE-CLICK TO RETURN TO LIVE</span></div>
              </div>

              <div className="trade-ticket min-w-0 flex flex-col">
                <div className="trade-ticket-tabs">
                  <span className="active">BUY</span>
                  <span className="inactive">SELL</span>
                  <span className="ticket-chevron">⌄</span>
                </div>
                <div className="trade-ticket-label">{MARKET_CRASH_ACTIVE ? "CRASH EVENT" : "MARKET"} <span>PRODUCT PURCHASE</span></div>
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
                  <span>{MARKET_CRASH_ACTIVE ? "DEMO STOCK" : "STOCK"} <b>{product.stock - product.sold}</b></span>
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
                <p className="trade-ticket-note">{MARKET_CRASH_ACTIVE ? "The demo crash price is fixed while you shop. No payment is taken." : "Adjust quantity to preview the candle. The total updates before you buy."}</p>
              </div>
            </div>
          </div>

          <section className="transaction-panel mt-5">
            <div className="transaction-heading">
              <div><span className="eyebrow">{MARKET_CRASH_ACTIVE ? "SIMULATED EVENT" : "ON-CHAIN ACTIVITY"}</span><h3>{MARKET_CRASH_ACTIVE ? "Market Crash activity" : "Recent transactions"}</h3></div>
              <span className="transaction-live"><i /> {MARKET_CRASH_ACTIVE ? "DEMO FEED" : "LIVE FEED"}</span>
            </div>
            <div className="transaction-list">
              {MARKET_CRASH_ACTIVE && <div className="transaction-row"><span className="crash-text">MARKET CRASH · price event</span><strong>−{CRASH_DISCOUNT_PERCENT}%</strong><time>Demo</time></div>}
              {transactions.map((transaction) => {
                const elapsed = Math.max(0, Math.floor((clock - transaction.time) / 60000));
                const timeLabel = elapsed < 1 ? "just now" : elapsed === 1 ? "1 min ago" : elapsed < 60 ? elapsed + " mins ago" : new Date(transaction.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                return (
                  <div className="transaction-row" key={transaction.id}>
                    <span className="transaction-buyer">{transaction.buyer}</span>
                    <strong>${transaction.amount.toFixed(2)}</strong>
                    <time>{timeLabel}</time>
                  </div>
                );
              })}
            </div>
            <p className="transaction-disclaimer">{MARKET_CRASH_ACTIVE ? "Illustrative price event and demo basket activity, not real sales." : "Illustrative mock activity. New purchases appear at the top."}</p>
          </section>
          <p className="mt-2 text-sm opacity-60">
            {MARKET_CRASH_ACTIVE ? "Market Crash demo prices are calculated from the usual demo price. Checkout is simulated." : "Price rises ~1% per 10% of stock bought. Max +10%."}
          </p>
        </div>
      </div>
    </div>
  );
}
