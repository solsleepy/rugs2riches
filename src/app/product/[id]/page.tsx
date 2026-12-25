"use client";

import { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getProduct, getCurrentPrice } from "@/lib/products";
import { useBasket } from "@/components/BasketProvider";

type Candle = { open: number; close: number; high: number; low: number; review?: string; user?: string };

function generateCandles(base: number, sold: number): Candle[] {
  const candles: Candle[] = [];
  let price = base * 0.95;
  for (let i = 0; i < 18; i++) {
    const change = (Math.random() - 0.4) * base * 0.02;
    const open = price;
    const close = Math.max(base * 0.8, price + change);
    const high = Math.max(open, close) * 1.01;
    const low = Math.min(open, close) * 0.99;
    candles.push({ open, close, high, low });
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
      review: ["Great quality!", "Chart is pumping!", "Love the rough print"][i % 3],
      user: ["trader1", "diamondhands", "rugpuller"][i % 3],
    });
  }
  return candles.slice(-14);
}

function playTone(freq: number, duration = 0.08, type: OscillatorType = "sine") {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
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

export default function ProductPage() {
  const params = useParams();
  const id = params.id as string;
  const product = getProduct(id);
  const { addItem, items } = useBasket();
  const [qty, setQty] = useState(1);
  const [selectedColor, setSelectedColor] = useState(product?.colors[0].name || "");
  const [selectedSize, setSelectedSize] = useState(product?.sizes?.[0] || "");
  const [candles, setCandles] = useState<Candle[]>([]);
  const [showReview, setShowReview] = useState<string | null>(null);
  const [animatedBoost, setAnimatedBoost] = useState(1);
  const [pumpBoost, setPumpBoost] = useState(0);
  const [peakBoost, setPeakBoost] = useState(0);
  const [exploding, setExploding] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [particleKey, setParticleKey] = useState(0);
  const animRef = useRef<number | null>(null);
  const pumpAnimRef = useRef<number | null>(null);
  const startBoost = useRef(1);
  const targetBoost = useRef(1);

  useEffect(() => {
    if (product) {
      setCandles(generateCandles(product.basePrice, product.sold));
      setSelectedColor(product.colors[0].name);
      setSelectedSize(product.sizes?.[0] || "");
    }
  }, [product]);

  useEffect(() => {
    if (qty > 1) playTone(440 + qty * 30, 0.09, "triangle");
    else playTone(320, 0.07, "sine");

    startBoost.current = animatedBoost;
    targetBoost.current = 1 + (qty - 1) * 0.012;
    const startTime = performance.now();
    const duration = 420;

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1);
      const eased = sineEase(t);
      const current = startBoost.current + (targetBoost.current - startBoost.current) * eased;
      setAnimatedBoost(current);
      if (t < 1) animRef.current = requestAnimationFrame(animate);
    };

    if (animRef.current) cancelAnimationFrame(animRef.current);
    animRef.current = requestAnimationFrame(animate);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [qty]);

  if (!product) return <div className="p-8">Product not found. <Link href="/shop">Back to shop</Link></div>;

  const currentPrice = getCurrentPrice(product);
  const displayPrice = Math.round(currentPrice * qty * 100) / 100;
  const inBasket = items.find((i) => i.productId === product.id && i.color === selectedColor);

  const addToBasket = () => {
    addItem(product.id, selectedColor, qty);
    playTone(520, 0.15, "square");
    playTone(780, 0.12, "sine");
    playTone(1040, 0.1, "triangle");

    setExploding(true);
    setShaking(true);
    setParticleKey((k) => k + 1);

    const peak = 0.028;
    setPumpBoost(peak);
    setPeakBoost(peak);

    setTimeout(() => {
      const start = performance.now();
      const settleDuration = 680;
      const startPump = peak;

      const settle = (now: number) => {
        const elapsed = now - start;
        const t = Math.min(elapsed / settleDuration, 1);
        const eased = sineEase(t);
        const current = startPump * (1 - eased);
        setPumpBoost(current);
        if (t < 1) {
          pumpAnimRef.current = requestAnimationFrame(settle);
        } else {
          setPumpBoost(0);
          setExploding(false);
        }
      };

      if (pumpAnimRef.current) cancelAnimationFrame(pumpAnimRef.current);
      pumpAnimRef.current = requestAnimationFrame(settle);
    }, 180);

    setTimeout(() => setShaking(false), 350);

    setCandles((prev) => {
      const last = prev[prev.length - 1] || { close: currentPrice };
      const baseClose = last.close * (1 + 0.004 * qty);
      return [
        ...prev.slice(-13),
        {
          open: last.close,
          close: baseClose,
          high: baseClose * 1.025,
          low: last.close * 0.997,
          review: "You just bought this!",
          user: "you",
        },
      ];
    });
  };

  const changeQty = (delta: number) => {
    const next = Math.max(1, qty + delta);
    setQty(next);
  };

  const displayCandles = candles.map((c, i) => {
    if (i !== candles.length - 1) return c;
    const baseClose = c.open * animatedBoost;
    const finalClose = baseClose * (1 + pumpBoost);
    return {
      ...c,
      close: finalClose,
      high: baseClose * (1 + peakBoost),
    };
  });

  const maxP = Math.max(...displayCandles.map((c) => c.high), currentPrice) * 1.02;
  const minP = Math.min(...displayCandles.map((c) => c.low), currentPrice) * 0.98;
  const range = maxP - minP || 1;
  const w = 600;
  const h = 280;

  const lastIndex = displayCandles.length - 1;
  const lastCandleCenterPercent = lastIndex >= 0
    ? ((lastIndex / displayCandles.length) * w + 10 + 15) / w * 100
    : 50;

  return (
    <div className={`min-h-screen p-4 md:p-8 ${shaking ? "shake" : ""}`}>
      <div className="flex items-center justify-between mb-6">
        <Link href="/shop" className="text-2xl font-marker hover:text-green-400">
          ← Shop
        </Link>
        <Link href="/basket" className="rough-border px-4 py-2">Basket</Link>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="flex-1">
          <div className="relative w-full aspect-square max-w-md rough-border overflow-hidden">
            <Image src={product.image} alt={product.name} fill className="object-contain p-4" unoptimized />
          </div>
          <h1 className="text-4xl font-marker mt-4">{product.name}</h1>
          <p className="mt-2 opacity-80">{product.description}</p>
          <div className="mt-4 flex gap-2">
            {product.colors.map((c) => (
              <button
                key={c.name}
                onClick={() => setSelectedColor(c.name)}
                className={`w-8 h-8 rounded-full border-2 ${selectedColor === c.name ? "border-green-400" : "border-white/30"}`}
                style={{ background: c.hex }}
              />
            ))}
          </div>
          {product.sizes && product.sizes.length > 0 && (
            <div className="mt-4">
              <div className="text-sm opacity-70 mb-1">Size</div>
              <div className="flex gap-2 flex-wrap">
                {product.sizes.map((s) => (
                  <button
                    key={s}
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

        <div className="flex-1">
          <div className="terminal-bg rough-border p-4 relative">
            <div className="flex justify-between items-end mb-2">
              <div>
                <div className="text-sm opacity-70">Price</div>
                <div className="text-4xl font-bold text-green-400">${currentPrice.toFixed(2)}</div>
              </div>
              <div className="text-right">
                <div className="text-sm opacity-70">Stock</div>
                <div>{product.stock - product.sold} / {product.stock}</div>
              </div>
            </div>

            <div className="relative">
              <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-64 mt-4">
                {displayCandles.map((c, i) => {
                  const isLast = i === displayCandles.length - 1;
                  const x = (i / displayCandles.length) * w + 10;
                  const yOpen = h - ((c.open - minP) / range) * h;
                  const yClose = h - ((c.close - minP) / range) * h;
                  const yHigh = h - ((c.high - minP) / range) * h;
                  const yLow = h - ((c.low - minP) / range) * h;
                  const isGreen = c.close >= c.open;
                  const candleH = Math.max(Math.abs(yClose - yOpen), 3);
                  const yBody = Math.min(yOpen, yClose);
                  return (
                    <g key={i} className={isLast && exploding ? "candle-explode" : ""}>
                      <line
                        x1={x + 15}
                        y1={isLast ? yHigh : yHigh}
                        x2={x + 15}
                        y2={yLow}
                        stroke={isGreen ? "#00ff88" : "#ff3355"}
                        strokeWidth={isLast ? (exploding ? 5 : 3) : 2}
                        strokeLinecap="round"
                      />
                      {isLast && peakBoost > 0.001 && (
                        <line
                          x1={x + 15}
                          y1={yHigh}
                          x2={x + 15}
                          y2={yBody}
                          stroke="#00ff88"
                          strokeWidth={exploding ? 5 : 3}
                          strokeLinecap="round"
                        />
                      )}
                      <rect
                        x={x}
                        y={yBody}
                        width="30"
                        height={candleH}
                        fill={isGreen ? (exploding && isLast ? "#aaffcc" : "#00ff88") : "#ff3355"}
                        stroke={isGreen ? "#00cc66" : "#cc2244"}
                        strokeWidth={exploding && isLast ? 4 : 2}
                        rx="2"
                      />
                      {c.user && !isLast && (
                        <g>
                          <circle
                            cx={x + 15}
                            cy={yHigh - 12}
                            r="8"
                            fill="#333"
                            stroke="#fff"
                            strokeWidth="1"
                            className="cursor-pointer"
                            onMouseEnter={() => setShowReview(c.review || null)}
                            onMouseLeave={() => setShowReview(null)}
                          />
                          <text x={x + 15} y={yHigh - 8} textAnchor="middle" fontSize="8" fill="#fff">
                            {c.user?.[0]?.toUpperCase()}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>

              {exploding && (
                <div className="absolute inset-0 pointer-events-none overflow-hidden" key={particleKey}>
                  {Array.from({ length: 14 }).map((_, pi) => {
                    const offset = (Math.random() - 0.5) * 36;
                    return (
                      <div
                        key={pi}
                        className="particle"
                        style={{
                          left: `calc(${lastCandleCenterPercent}% + ${offset}px - 3.5px)`,
                          top: "16%",
                          animationDelay: `${pi * 0.012}s`,
                        }}
                      />
                    );
                  })}
                </div>
              )}
            </div>

            {showReview && (
              <div className="mt-2 p-2 bg-black/70 rough-border text-sm">{showReview}</div>
            )}
          </div>

          <div className="mt-6 flex items-center gap-4">
            <div className="flex items-center gap-2">
              <button onClick={() => changeQty(-1)} className="rough-border px-3 py-1 text-xl">-</button>
              <span className="text-2xl w-12 text-center">{qty}</span>
              <button onClick={() => changeQty(1)} className="rough-border px-3 py-1 text-xl">+</button>
            </div>
            <div className="text-2xl font-bold">${displayPrice.toFixed(2)}</div>
            <button
              onClick={addToBasket}
              className="ml-auto rough-border px-6 py-3 text-xl hover:bg-green-500/30 font-marker"
            >
              {inBasket ? "Add more" : "Add to basket"}
            </button>
          </div>
          <p className="mt-2 text-sm opacity-60">
            Price rises ~1% per 10% of stock bought. Max +10%.
          </p>
        </div>
      </div>
    </div>
  );
}
