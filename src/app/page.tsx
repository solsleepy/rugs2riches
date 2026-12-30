import Image from "next/image";
import Link from "next/link";
import { getCurrentPrice, type Product } from "@/lib/products";
import { MarketTicker } from "@/components/MarketShell";

import { getBestSellingHandles, getCatalogue } from "@/lib/commerce";
import { HeroProductCarousel } from "@/components/HeroProductCarousel";
import { selectHeroProducts } from "@/lib/hero-products";

function PriceTag({ value }: { value: number }) {
  return <span className="price-tag">£{value.toFixed(2)}</span>;
}

function MarketLine() {
  return (
    <svg className="market-line" viewBox="0 0 560 190" role="img" aria-label="Decorative rising market line">
      <defs>
        <linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#00ff88" stopOpacity=".22" />
          <stop offset="100%" stopColor="#00ff88" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M0 154 L42 139 L76 148 L112 111 L145 124 L181 92 L217 107 L252 74 L288 88 L322 52 L356 68 L394 34 L428 48 L463 22 L500 35 L560 8 L560 190 L0 190Z" fill="url(#chartFill)" />
      <path d="M0 154 L42 139 L76 148 L112 111 L145 124 L181 92 L217 107 L252 74 L288 88 L322 52 L356 68 L394 34 L428 48 L463 22 L500 35 L560 8" fill="none" stroke="#00ff88" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      <path d="M0 178 H560 M0 130 H560 M0 82 H560 M0 34 H560" stroke="rgba(255,255,255,.09)" strokeDasharray="3 7" />
      <circle cx="560" cy="8" r="5" fill="#00ff88" />
    </svg>
  );
}

export default async function Home() {
  const [{products},bestSellingHandles]=await Promise.all([getCatalogue(),getBestSellingHandles()]);
  const featured = ["r2r-hoodie", "diamond-hat", "r2r-tee"].map(id=>products.find(p=>p.id===id)).filter((p):p is Product=>Boolean(p));
  const slides=selectHeroProducts(products,bestSellingHandles);
  return (
    <main className="home-shell">
      <MarketTicker />

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-rule" /> THE UNOFFICIAL UNIFORM OF THE MARKETS</div>
          <h1>MAKE<br />YOUR <span className="outline-word">MOVE.</span></h1>
          <p className="hero-description">For the ones who buy the dip, back their conviction and wear the volatility. Trading culture, taken off the screen.</p>
          <div className="hero-actions">
            <Link href="/shop" className="button-primary">Explore the collection <span>↗</span></Link>
            <Link href="/about" className="text-link">Our point of view <span>→</span></Link>
          </div>
          <div className="hero-footnote"><span>01 / 03</span><span>NOT FINANCIAL ADVICE. VERY GOOD APPAREL.</span></div>
        </div>

        <HeroProductCarousel slides={slides} ranked={bestSellingHandles.length>0} />
      </section>

      <section className="collection-section">
        <div className="section-heading">
          <div><div className="eyebrow"><span className="eyebrow-rule" /> THE CURRENT POSITIONS</div><h2>THE <span>COLLECTION.</span></h2></div>
          <Link href="/discover" className="text-link collection-link">View all products <span>↗</span></Link>
        </div>
        <div className="product-grid">
          {featured.map((product, index) => (
            <Link href={`/product/${product.id}`} className="product-card" key={product.id}>
              <div className="product-image-wrap">
                <span className="product-number">0{index + 1} / R2R</span>
                <span className="product-arrow">↗</span>
                <Image src={product.image} alt={product.name} fill sizes="(max-width: 700px) 90vw, 30vw" className="product-image" />
              </div>
              <div className="product-meta"><span>{product.type.toUpperCase()} / {product.category==="best-sellers"?"FEATURED":product.category.replace("-", " ").toUpperCase()}</span><PriceTag value={getCurrentPrice(product)} /></div>
              <h3>{product.name}</h3>
              <p>{product.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="manifesto">
        <div className="manifesto-label">THE R2R THESIS <span>///</span> 001</div>
        <div className="manifesto-main"><p>THE MARKET IS A MINDSET.</p><h2>STAY IN<br /><span>THE GAME.</span></h2></div>
        <div className="manifesto-side"><MarketLine /><p>Not here to predict the next candle. Here for the culture around it. A little conviction, a little chaos, and a uniform for the ride.</p><Link href="/about" className="text-link">Read the thesis <span>↗</span></Link></div>
      </section>

    </main>
  );
}
