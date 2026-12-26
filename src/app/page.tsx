import Image from "next/image";
import Link from "next/link";
import { products, getCurrentPrice } from "@/lib/products";

const featured = ["r2r-hoodie", "diamond-hat", "r2r-tee"]
  .map((id) => products.find((product) => product.id === id))
  .filter((product): product is (typeof products)[number] => Boolean(product));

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

export default function Home() {
  return (
    <main className="home-shell">
      <div className="topline">
        <span><i className="status-dot" /> Independent trading culture</span>
        <span className="topline-right">BUILT FOR THE UPSIDE <b>↗</b></span>
      </div>

      <header className="site-header">
        <Link href="/" className="brand-lockup" aria-label="Rugs2Riches home">
          <Image src="/logo.png" alt="" width={54} height={54} priority className="brand-mark" />
          <span>RUGS<span className="brand-green">2</span>RICHES</span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <Link href="/shop">Shop <span>01</span></Link>
          <Link href="/discover">Discover <span>02</span></Link>
          <Link href="/leaderboard">Leaderboard <span>03</span></Link>
          <Link href="/about">The thesis <span>04</span></Link>
        </nav>
        <Link href="/basket" className="header-basket">Basket <span>↗</span></Link>
      </header>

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

        <div className="hero-art">
          <div className="art-index"><span>R2R / OBJECT 001</span><span>ISSUE 01 — 2026</span></div>
          <div className="hero-product-frame">
            <div className="frame-corner frame-corner-tl" />
            <div className="frame-corner frame-corner-br" />
            <div className="hero-stamp">RUGS<br /><span>TO</span><br />RICHES</div>
            <Image src="/hoodie-front.png" alt="Rugs2Riches chart hoodie" fill priority sizes="(max-width: 800px) 90vw, 45vw" className="hero-product-image" />
            <div className="hero-product-label"><span>THE CHART HOODIE</span><strong>R2R / 001</strong></div>
          </div>
          <div className="art-caption"><span>VOLATILITY LOOKS GOOD ON YOU.</span><span className="caption-mark">✳</span></div>
        </div>
      </section>

      <section className="market-strip" aria-label="Brand ticker">
        <div className="market-strip-label"><i className="status-dot" /> R2R MARKET WATCH</div>
        <div className="market-items">
          <span>CONVICTION <b>↑ 100%</b></span><span>DIAMOND HANDS <b>HOLD</b></span><span>FOMO INDEX <b>LOW</b></span><span>STYLE ALPHA <b>+∞</b></span>
        </div>
        <span className="market-session">SESSION 001 / ALWAYS OPEN</span>
      </section>

      <section className="collection-section">
        <div className="section-heading">
          <div><div className="eyebrow"><span className="eyebrow-rule" /> THE CURRENT POSITIONS</div><h2>THE <span>COLLECTION.</span></h2></div>
          <Link href="/shop" className="text-link collection-link">View all products <span>↗</span></Link>
        </div>
        <div className="product-grid">
          {featured.map((product, index) => (
            <Link href="/shop" className="product-card" key={product.id}>
              <div className="product-image-wrap">
                <span className="product-number">0{index + 1} / R2R</span>
                <span className="product-arrow">↗</span>
                <Image src={product.image} alt={product.name} fill sizes="(max-width: 700px) 90vw, 30vw" className="product-image" />
              </div>
              <div className="product-meta"><span>{product.type.toUpperCase()} / {product.category.replace("-", " ").toUpperCase()}</span><PriceTag value={getCurrentPrice(product)} /></div>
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

      <footer className="site-footer">
        <Link href="/" className="footer-brand">RUGS<span>2</span>RICHES®</Link>
        <span>BUY THE DIP. HOLD THE RUG.</span>
        <div><Link href="/shop">SHOP</Link><Link href="/about">ABOUT</Link><Link href="/leaderboard">LEADERBOARD</Link></div>
        <small>© 2026 RUGS2RICHES. ALL POSITIONS RESERVED.</small>
      </footer>
    </main>
  );
}
