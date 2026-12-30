"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getCurrentPrice, marketMoves, type Product } from "@/lib/products";
import { useCatalogue } from "@/components/CatalogueProvider";
import { useBasket } from "@/components/BasketProvider";
import { basketItemKey, basketVariantLabel } from "@/lib/basket";

const WATCHLIST_KEY = "rugs2riches-watchlist-v1";

type WatchlistState = {
  ids: string[];
  ready: boolean;
  toggle: (id: string) => void;
};
const WatchlistContext = createContext<WatchlistState | null>(null);

export function WatchlistProvider({ children }: { children: ReactNode }) {
  const {getProduct} = useCatalogue();
  const [ids, setIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(WATCHLIST_KEY) ?? "[]");
      if (Array.isArray(saved)) {
        setIds([...new Set(saved.filter((id): id is string => typeof id === "string" && Boolean(getProduct(id))))]);
      }
    } catch {
      // The watchlist still works in memory if storage is unavailable.
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(WATCHLIST_KEY, JSON.stringify(ids)); } catch {}
  }, [ids, ready]);

  // Other tabs share a saved watchlist; keep active interest reports consistent.
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== WATCHLIST_KEY) return;
      try {
        const saved: unknown = JSON.parse(event.newValue ?? "[]");
        if (Array.isArray(saved)) {
          const next = [...new Set(saved.filter((id): id is string => typeof id === "string" && Boolean(getProduct(id))))];
          setIds(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
        }
      } catch {}
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const toggle = (id: string) => {
    if (!getProduct(id)) return;
    setIds((prev) => prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]);
  };

  return <WatchlistContext.Provider value={{ ids, ready, toggle }}>{children}</WatchlistContext.Provider>;
}

export function useWatchlist() {
  const context = useContext(WatchlistContext);
  if (!context) throw new Error("WatchlistProvider is missing");
  return context;
}

type IconName = "terminal" | "discover" | "leaderboard" | "thesis" | "contact" | "basket" | "account" | "star" | "chevron" | "checkout";
function NavIcon({ name, filled = false }: { name: IconName; filled?: boolean }) {
  let shape: ReactNode;
  switch (name) {
    case "terminal":
      shape = <><path d="M5 3v18M12 3v18M19 3v18"/><rect x="3" y="8" width="4" height="7" rx=".7" fill="currentColor"/><rect x="10" y="4" width="4" height="8" rx=".7" fill="currentColor"/><rect x="17" y="11" width="4" height="6" rx=".7" fill="currentColor"/></>;
      break;
    case "discover":
      shape = <><circle cx="12" cy="12" r="9"/><path d="m16 8-2.4 5.6L8 16l2.4-5.6L16 8Z"/></>;
      break;
    case "leaderboard":
      shape = <><path d="M4 20h16"/><rect x="5" y="12" width="4" height="8" rx=".7"/><rect x="10" y="5" width="4" height="15" rx=".7"/><rect x="15" y="9" width="4" height="11" rx=".7"/></>;
      break;
    case "thesis":
      shape = <><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></>;
      break;
    case "contact":
      shape = <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>;
      break;
    case "basket":
      shape = <><path d="M4 8h16l-1 13H5L4 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></>;
      break;
    case "checkout":
      shape = <><rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M3 9h18M7 15h4M15 15h2"/></>;
      break;
    case "account":
      shape = <><circle cx="12" cy="8" r="3.5"/><path d="M4.5 20v-2a7.5 7.5 0 0 1 15 0v2"/></>;
      break;
    case "star":
      shape = <path d="m12 3 2.8 5.7 6.3.9-4.6 4.4 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.4 6.3-.9L12 3Z" fill={filled ? "currentColor" : "none"}/>;
      break;
    case "chevron":
      shape = <path d="m6 9 6 6 6-6"/>;
      break;
  }
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{shape}</svg>;
}

export function StarButton({ productId, className = "" }: { productId: string; className?: string }) {
  const {getProduct} = useCatalogue();
  const { ids, ready, toggle } = useWatchlist();
  const active = ids.includes(productId);
  const productName = getProduct(productId)?.name ?? "item";
  const label = active ? `Remove ${productName} from watchlist` : `Add ${productName} to watchlist`;
  return (
    <button type="button" className={`r2r-star ${active ? "is-starred" : ""} ${className}`} title={label} aria-label={label} aria-pressed={active} disabled={!ready}
      onClick={(event) => { event.preventDefault(); event.stopPropagation(); toggle(productId); }}>
      <NavIcon name="star" filled={active}/>
    </button>
  );
}

const navigation: { href: string; label: string; icon: IconName }[] = [
  { href: "/shop", label: "Terminal", icon: "terminal" },
  { href: "/discover", label: "Discover", icon: "discover" },
  { href: "/leaderboard", label: "Leaderboard", icon: "leaderboard" },
  { href: "/about", label: "The thesis", icon: "thesis" },
  { href: "/contact", label: "Contact", icon: "contact" },
];

export function SiteHeader() {
  const {getProduct} = useCatalogue();
  const pathname = usePathname() ?? "/";
  const tradingRoute = pathname === "/shop" || pathname.startsWith("/product/");
  const [compact, setCompact] = useState(false);
  const { ids, ready } = useWatchlist();
  const { items, removeItem } = useBasket();
  const basketCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const basketTotal = items.reduce((sum, item) => {
    const product = getProduct(item.productId);
    return sum + (product ? getCurrentPrice(product,item) * item.quantity : 0);
  }, 0);
  type DrawerView = "watchlist" | "basket";
  const [drawerOverride, setDrawerOverride] = useState<{ path: string; view: DrawerView; open: boolean } | null>(null);
  useEffect(() => { setDrawerOverride(null); }, [pathname]);
  const drawer = drawerOverride?.path === pathname ? drawerOverride : { path: pathname, view: "watchlist" as DrawerView, open: tradingRoute };
  const toggleDrawer = (view: DrawerView) => {
    setDrawerOverride({ path: pathname, view, open: !(drawer.open && drawer.view === view) });
  };
  const watchOpen = drawer.open && drawer.view === "watchlist";
  const basketOpen = drawer.open && drawer.view === "basket";
  const watchProducts = ids.map(getProduct).filter((product): product is Product => Boolean(product));

  return (
    <header className="r2r-site-header" data-compact={compact} data-drawer-open={drawer.open}>
      <div className="r2r-header-inner r2r-nav-row">
        <Link href="/" className="brand-lockup r2r-brand" aria-label="Rugs2Riches home" title="Home">
          <Image src="/r2r-header-logo.png" alt="" width={54} height={54} priority className="brand-mark"/>
        </Link>
        <nav id="r2r-main-navigation" className="r2r-main-nav" aria-label="Main navigation">
          {navigation.map(({ href, label, icon }) => {
            const active = pathname === href || (href === "/shop" && pathname.startsWith("/product/"));
            return <Link key={href} href={href} className={`r2r-nav-link ${active ? "is-current" : ""}`} aria-current={active ? "page" : undefined} aria-label={label} title={label}>
              <span className="r2r-nav-icon"><NavIcon name={icon}/></span><span className="r2r-nav-label">{label}</span>
            </Link>;
          })}
        </nav>
        <div className="r2r-header-actions">
          <button type="button" className={`r2r-nav-link r2r-watch-toggle ${watchOpen ? "is-current" : ""}`} aria-label={`Watchlist, ${ids.length} saved items`} title="Watchlist" aria-expanded={watchOpen} aria-controls="r2r-header-drawer"
            onClick={() => toggleDrawer("watchlist")}>
            <NavIcon name="star" filled={ids.length > 0}/>
            {ids.length > 0 && <span className="r2r-count">{ids.length}</span>}
          </button>
          <button type="button" className={`r2r-nav-link r2r-basket-link ${basketOpen ? "is-current" : ""}`} aria-label={`Basket, ${basketCount} units, £${basketTotal.toFixed(2)}`} title={`Basket · £${basketTotal.toFixed(2)}`} aria-expanded={basketOpen} aria-controls="r2r-header-drawer" onClick={() => toggleDrawer("basket")}>
            <NavIcon name="basket"/><span className="r2r-basket-label">Basket</span>
            {basketCount > 0 && <span className="r2r-count">{basketCount}</span>}
          </button>
          <Link href="/checkout" className={`r2r-nav-link r2r-checkout-link ${pathname === "/checkout" ? "is-current" : ""}`} aria-label="Checkout" title="Checkout" aria-current={pathname === "/checkout" ? "page" : undefined}>
            <NavIcon name="checkout"/><span className="r2r-checkout-label">Checkout</span>
          </Link>
          <Link href="/account" className={`r2r-nav-link ${pathname === "/account" ? "is-current" : ""}`} aria-label="Account" title="Account" aria-current={pathname === "/account" ? "page" : undefined}><NavIcon name="account"/></Link>
          <button type="button" className="r2r-nav-link r2r-header-collapse" aria-label={compact ? "Expand navigation" : "Collapse navigation"} title={compact ? "Expand navigation" : "Collapse navigation"} aria-expanded={!compact} aria-controls="r2r-main-navigation" onClick={() => setCompact((prev) => !prev)}>
            <NavIcon name="chevron"/>
          </button>
        </div>
      </div>
      <div className={`r2r-watch-drop ${drawer.open ? "is-open" : ""}`} id="r2r-header-drawer" inert={!drawer.open} aria-hidden={!drawer.open}>
        <div className="r2r-watch-clip">
          <div className="r2r-header-inner r2r-watch-row">
            <div className="r2r-watch-label"><NavIcon name={drawer.view === "watchlist" ? "star" : "basket"}/> <span>{drawer.view === "watchlist" ? "WATCHLIST" : "BASKET"}</span></div>
            <div className="r2r-watch-items" key={drawer.view}>
              {drawer.view === "watchlist" ? (
                !ready ? <span className="r2r-watch-empty">Loading saved items…</span> : watchProducts.length === 0 ? <span className="r2r-watch-empty">Star any product to add it here.</span> : watchProducts.map((product) => (
                  <div className="r2r-watch-item" key={product.id}>
                    <Link href={`/product/${product.id}`} title={product.name}><span>{product.name}</span><b>£{getCurrentPrice(product).toFixed(2)}</b></Link>
                    <StarButton productId={product.id} className="r2r-watch-remove"/>
                  </div>
                ))
              ) : (
                basketCount === 0 ? <span className="r2r-watch-empty">Your basket is empty.</span> : items.map((item) => {
                  const product = getProduct(item.productId);
                  if (!product) return null;
                  return <div className="r2r-watch-item r2r-basket-item" key={basketItemKey(item)}>
                    <Link href={`/product/${product.id}`} title={`${product.name} · ${basketVariantLabel(item)}`}>
                      <span>{product.name}</span><small>{basketVariantLabel(item)} ×{item.quantity}</small><b>£{(getCurrentPrice(product,item) * item.quantity).toFixed(2)}</b>
                    </Link>
                    <button type="button" className="r2r-basket-remove" title={`Remove ${product.name} (${basketVariantLabel(item)})`} aria-label={`Remove ${product.name} (${basketVariantLabel(item)}) from basket`} onClick={() => removeItem(item)}>×</button>
                  </div>;
                })
              )}
            </div>
            {drawer.view === "basket" && <div className="r2r-basket-summary"><span>Total <b>£{basketTotal.toFixed(2)}</b></span><Link href="/basket" title="Edit basket">Edit</Link></div>}
            <button type="button" className="r2r-watch-close" aria-label={`Collapse ${drawer.view}`} title={`Collapse ${drawer.view}`} onClick={() => setDrawerOverride({ path: pathname, view: drawer.view, open: false })}><NavIcon name="chevron"/></button>
          </div>
        </div>
      </div>
    </header>
  );
}

export function MarketTicker() {
  const {products} = useCatalogue();
  return (
    <section className="r2r-market-ticker" aria-label="Product market watch, simulated market changes">
      <div className="r2r-market-label"><i className="status-dot"/><span>MARKET WATCH</span><small>DEMO</small></div>
      <div className="r2r-ticker-window">
        <div className="r2r-ticker-track">
          {[0, 1].map((repeat) => (
            <div key={repeat} className="r2r-ticker-group" aria-hidden={repeat === 1 ? true : undefined}>
              {products.map((product) => {
                const move = marketMoves[product.id] ?? 0;
                return <Link href={`/product/${product.id}`} key={product.id} className="r2r-ticker-item" tabIndex={repeat === 1 ? -1 : undefined}>
                  <span>{product.name}</span><b>£{getCurrentPrice(product).toFixed(2)}</b><small className={move >= 0 ? "is-up" : "is-down"}>{move >= 0 ? "+" : ""}{move.toFixed(2)}%</small>
                </Link>;
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
