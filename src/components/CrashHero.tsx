import Image from "next/image";
import Link from "next/link";
import { getCurrentPrice, getPreEventPrice, type Product } from "@/lib/products";
import { CRASH_DISCOUNT_PERCENT } from "@/lib/market-event";

export function CrashLine({ className = "" }: { className?: string }) {
  // Native vector design; an animated illustration, not an actual transaction history.
  const path = "M0 39 L42 47 L68 27 L93 38 L128 24 L160 43 L192 31 L221 57 L251 39 L275 51 L300 47 L314 105 L334 96 L353 144 L379 132 L396 179 L429 168 L452 192 L477 182 L500 210 L529 205 L560 232";
  const gradientId = className === "market-line" ? "crash-line-footer-gradient" : "crash-line-hero-gradient";
  return (
    <svg viewBox="0 0 560 250" className={className} aria-hidden="true" preserveAspectRatio="none">
      <defs><linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#ff4162" stopOpacity=".24"/><stop offset="100%" stopColor="#ff4162" stopOpacity=".015"/></linearGradient></defs>
      <path d="M0 39 L42 47 L68 27 L93 38 L128 24 L160 43 L192 31 L221 57 L251 39 L275 51 L300 47 L314 105 L334 96 L353 144 L379 132 L396 179 L429 168 L452 192 L477 182 L500 210 L529 205 L560 232 L560 250 L0 250Z" fill={`url(#${gradientId})`} />
      <path d={path} fill="none" stroke="#ff4162" strokeWidth="2.8" vectorEffect="non-scaling-stroke" className="crash-line-path" pathLength="1"/>
      <circle cx="560" cy="232" r="4" fill="#ff4162"/>
    </svg>
  );
}

export default function CrashHero({ product }: { product: Product }) {
  return (
    <section className="hero crash-hero">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-rule"/> R2R / SPECIAL EVENT <span className="crash-hero-demo">DEMO</span></div>
        <h1>THE<br/>MARKET<br/><span className="outline-word">RUGGED.</span></h1>
        <p className="hero-description">Red candles. Real style. Buy the dip in our Market Crash event concept. Every demo product is {CRASH_DISCOUNT_PERCENT}% below its normal demo price.</p>
        <div className="hero-actions">
          <Link href="/discover" className="button-primary">SHOP THE CRASH <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 5l14 14m-8 0h8v-8" strokeLinecap="round" strokeLinejoin="round"/></svg></Link>
          <Link href="/shop" className="text-link">Open the terminal <span>→</span></Link>
        </div>
        <div className="hero-footnote"><span>EVENT / 001</span><span>DEMONSTRATION ONLY · NO PAYMENT TAKEN</span></div>
      </div>
      <div className="hero-art crash-hero-art">
        <div className="art-index"><span>R2R / MARKET ALERT</span><span>EVENT DEMO — 001</span></div>
        <div className="crash-hero-frame">
          <div className="crash-frame-grid" aria-hidden="true"/>
          <CrashLine className="crash-hero-chart"/>
          <div className="crash-hero-badge"><span>MARKET DROP</span><strong>−{CRASH_DISCOUNT_PERCENT}%</strong><small>ALL DEMO LISTINGS</small></div>
          <div className="crash-hero-product">
            <Image src={product.image} alt={product.name} fill priority sizes="(max-width: 640px) 90vw, 40vw" className="object-contain"/>
          </div>
          <div className="crash-hero-tag"><div><span>FEATURED / {product.name}</span><del>${getPreEventPrice(product).toFixed(2)}</del></div><strong>${getCurrentPrice(product).toFixed(2)}</strong></div>
        </div>
        <div className="art-caption"><span>THE DIP IS A DRESS CODE.</span><span>↘</span></div>
      </div>
    </section>
  );
}
