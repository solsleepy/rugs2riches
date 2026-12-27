"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { products, getCurrentPrice, getPreEventPrice, Product } from "@/lib/products";
import { MARKET_CRASH_ACTIVE, CRASH_DISCOUNT_PERCENT } from "@/lib/market-event";
import { useBasket } from "@/components/BasketProvider";
import { StarButton } from "@/components/MarketShell";

function ProductRow({ product }: { product: Product }) {
  const { addItem } = useBasket();
  const router = useRouter();
  const productHref = `/product/${product.id}`;

  const openListing = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target;
    // Keep the preview, star, info and quick-buy controls independent, including their portals.
    if (event.defaultPrevented || !(target instanceof Element) || !event.currentTarget.contains(target) || target.closest("button, a, [data-row-action]")) return;
    if (window.getSelection()?.toString()) return;
    router.push(productHref);
  };
  const [hovered, setHovered] = useState(false);
  const [tapPreview, setTapPreview] = useState(false);
  const [colorHover, setColorHover] = useState<string | null>(null);
  const [showDesc, setShowDesc] = useState(false);
  const [popupPos, setPopupPos] = useState({ top: 0, left: 0, size: 0 });
  const [descPos, setDescPos] = useState({ top: 0, left: 0 });
  const [shaking, setShaking] = useState(false);
  const [bursting, setBursting] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const iconRef = useRef<HTMLButtonElement>(null);
  const descRef = useRef<HTMLDivElement>(null);
  const buyRef = useRef<HTMLButtonElement>(null);
  const price = getCurrentPrice(product);
  const remaining = product.stock - product.sold;

  const updatePopupPos = () => {
    if (!iconRef.current) return;
    const rect = iconRef.current.getBoundingClientRect();
    const margin = 12;
    const gap = 12;
    // A true large-detail preview: about 6x the thumbnail width, bounded by the screen.
    const size = Math.max(0, Math.min(rect.width * 6, 640, window.innerWidth - margin * 2, window.innerHeight - margin * 2));
    const maxLeft = window.innerWidth - size - margin;
    const maxTop = window.innerHeight - size - margin;
    const preferredLeft = rect.right + gap + size <= window.innerWidth - margin
      ? rect.right + gap
      : rect.left - gap - size >= margin
        ? rect.left - gap - size
        : rect.left + rect.width / 2 - size / 2;
    setPopupPos({
      size,
      left: Math.max(margin, Math.min(maxLeft, preferredLeft)),
      top: Math.max(margin, Math.min(maxTop, rect.top + rect.height / 2 - size / 2)),
    });
  };

  const updateDescPos = () => {
    if (descRef.current) {
      const rect = descRef.current.getBoundingClientRect();
      const popupWidth = 180;
      const popupHeight = 120;
      let left = rect.left + rect.width / 2 - popupWidth / 2;
      left = Math.max(12, Math.min(left, window.innerWidth - popupWidth - 12));
      // Prefer above the icon so it sits on top of the table content
      let top = rect.top - popupHeight - 8;
      if (top < 60) top = rect.bottom + 8;
      if (top + popupHeight > window.innerHeight - 20) top = Math.max(60, window.innerHeight - popupHeight - 20);
      setDescPos({ top, left });
    }
  };

  const handleImagePointerEnter = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    setTapPreview(false);
    updatePopupPos();
    setHovered(true);
  };

  const handleImageClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    updatePopupPos();
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    setTapPreview(!canHover);
    setHovered((prev) => canHover ? true : !prev);
  };

  const handleDescEnter = () => {
    if (window.innerWidth >= 768) {
      setShowDesc(true);
      requestAnimationFrame(updateDescPos);
    }
  };
  const handleDescLeave = () => {
    if (window.innerWidth >= 768) setShowDesc(false);
  };
  const handleDescClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = !showDesc;
    setShowDesc(next);
    if (next) requestAnimationFrame(updateDescPos);
  };

  const handleBuy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (product.sizes?.length) {
      router.push(productHref);
      return;
    }
    addItem({ productId: product.id, color: product.colors[0].name, size: null });
    setShaking(true);
    setBursting(true);
    setBurstKey((k) => k + 1);
    setTimeout(() => setShaking(false), 350);
    setTimeout(() => setBursting(false), 600);
  };

  useEffect(() => {
    if (!hovered) return;
    const dismiss = () => setHovered(false);
    const handleOutside = (e: PointerEvent) => {
      if (!tapPreview && !iconRef.current?.contains(e.target as Node)) dismiss();
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleKey);
    window.addEventListener("scroll", dismiss, true);
    window.addEventListener("resize", dismiss);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleKey);
      window.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("resize", dismiss);
    };
  }, [hovered, tapPreview]);

  useEffect(() => {
    if (!showDesc) return;
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (descRef.current && !descRef.current.contains(target)) {
        setShowDesc(false);
      }
    };
    const timer = setTimeout(() => {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }, 150);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [showDesc]);

  const imagePopup = hovered && popupPos.size > 0 && typeof document !== "undefined" ? createPortal(
    <div
      className={`fixed inset-0 z-[9999] ${tapPreview ? "bg-black/60 pointer-events-auto" : "pointer-events-none"}`}
      onClick={tapPreview ? (e) => { e.stopPropagation(); setHovered(false); } : undefined}
      role={tapPreview ? "dialog" : undefined}
      aria-label={tapPreview ? `Image preview of ${product.name}` : undefined}
    >
      <div
        className="absolute overflow-hidden rounded-xl border border-white/25 shadow-2xl animate-in fade-in zoom-in-95 duration-150 r2r-product-backlight"
        style={{ top: popupPos.top, left: popupPos.left, width: popupPos.size, height: popupPos.size }}
      >
        <Image
          src={product.image}
          alt=""
          fill
          sizes={`${popupPos.size}px`}
          className="object-contain p-3 sm:p-5"
          unoptimized
        />
        {tapPreview && <button type="button" aria-label="Close image preview" className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/70 text-lg text-white">×</button>}
      </div>
    </div>,
    document.body
  ) : null;

  const descPopup = showDesc && typeof document !== "undefined" ? createPortal(
    <div
      className="fixed z-[9998] w-[180px] bg-zinc-900/95 backdrop-blur-md rough-border p-3 text-xs shadow-2xl pointer-events-auto max-h-48 overflow-y-auto"
      style={{ top: descPos.top, left: descPos.left }}
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
    >
      <div className="font-marker text-sm mb-1 text-green-400">{product.name}</div>
      <p className="leading-relaxed">{product.description}</p>
    </div>,
    document.body
  ) : null;

  const burstParticles = bursting && typeof document !== "undefined" ? createPortal(
    <div className="fixed inset-0 pointer-events-none z-[9997]" key={burstKey}>
      {Array.from({ length: 16 }).map((_, i) => {
        const angle = (i / 16) * Math.PI * 2;
        const dist = 40 + Math.random() * 50;
        const tx = Math.cos(angle) * dist;
        const ty = Math.sin(angle) * dist;
        const rect = buyRef.current?.getBoundingClientRect();
        const left = rect ? rect.left + rect.width / 2 : 0;
        const top = rect ? rect.top + rect.height / 2 : 0;
        return (
          <div
            key={i}
            className="burst-particle"
            style={{
              left,
              top,
              "--tx": `${tx}px`,
              "--ty": `${ty}px`,
            } as React.CSSProperties}
          />
        );
      })}
    </div>,
    document.body
  ) : null;

  return (
    <div className={`flex items-center gap-3 px-3 py-4 lg:py-5 hover:bg-white/[0.03] transition-colors relative group border-b border-white/[0.07] cursor-pointer ${shaking ? "shake" : ""}`} onClick={openListing}>
      <div className="relative shrink-0">
      <button
        ref={iconRef}
        type="button"
        aria-label={`Preview ${product.name}`}
        aria-expanded={hovered}
        className="relative h-20 w-20 lg:h-24 lg:w-24 2xl:h-28 2xl:w-28 flex-shrink-0 overflow-hidden rounded-lg border border-white/20 cursor-zoom-in focus-visible:outline-2 focus-visible:outline-green-400 r2r-product-backlight"
        onPointerEnter={handleImagePointerEnter}
        onPointerLeave={(e) => { if (e.pointerType !== "touch") setHovered(false); }}
        onFocus={(e) => {
          if (e.currentTarget.matches(":focus-visible")) {
            setTapPreview(false);
            updatePopupPos();
            setHovered(true);
          }
        }}
        onBlur={() => { if (!tapPreview) setHovered(false); }}
        onClick={handleImageClick}
      >
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes="(min-width: 1536px) 112px, (min-width: 1024px) 96px, 80px"
          className="object-contain p-1"
          unoptimized
        />
      </button>
      <StarButton productId={product.id} className="r2r-thumbnail-star" />
      </div>

      {imagePopup}

      <div className="flex-1 min-w-0">
        <Link href={productHref} className="block font-semibold text-base xl:text-lg leading-tight line-clamp-2 break-words group-hover:text-green-400 transition-colors">
          {product.name}
        </Link>
        <div className="flex flex-wrap items-center gap-1.5 mt-2">
          {product.colors.slice(0, 4).map((c) => (
            <div
              key={c.name}
              className="w-3.5 h-3.5 rounded-full border border-white/30 cursor-pointer"
              style={{ background: c.hex }}
              onMouseEnter={() => setColorHover(c.name)}
              onMouseLeave={() => setColorHover(null)}
            />
          ))}
          {colorHover && <span className="text-xs ml-1 opacity-60">{colorHover}</span>}
          <div
            ref={descRef}
            data-row-action
            className="ml-1 w-4 h-4 flex items-center justify-center text-[10px] border border-white/30 rounded-full cursor-pointer opacity-60 hover:opacity-100"
            onMouseEnter={handleDescEnter}
            onMouseLeave={handleDescLeave}
            onClick={handleDescClick}
          >
            i
          </div>
        </div>
      </div>

      {descPopup}
      {burstParticles}

      <div className="flex shrink-0 flex-col items-end gap-2 text-xs tabular-nums">
        <div className="font-semibold text-green-400 text-base xl:text-lg">{MARKET_CRASH_ACTIVE && <del className="crash-was-price">${getPreEventPrice(product).toFixed(2)}</del>} ${price.toFixed(2)}</div>
        {MARKET_CRASH_ACTIVE && <span className="crash-list-badge">−{CRASH_DISCOUNT_PERCENT}%</span>}
        <div className="opacity-55 text-[11px]">{remaining} {MARKET_CRASH_ACTIVE ? "demo stock" : "left"}</div>
        <button
          ref={buyRef}
          type="button"
          aria-label={product.sizes?.length ? `Select size for ${product.name}` : `Buy ${product.name}`}
          onClick={handleBuy}
          className="px-3 py-1.5 text-xs rough-border buy-glow transition-all"
        >
          {product.sizes?.length ? "Select size" : "Buy"}
        </button>
      </div>
    </div>
  );
}

function Column({ title, items, isNew, isHot }: { title: string; items: Product[]; isNew?: boolean; isHot?: boolean }) {
  const [typeFilter, setTypeFilter] = useState("all");
  const [colorFilter, setColorFilter] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const [newList, setNewList] = useState<Product[]>(items);
  const newListRef = useRef(items);

  useEffect(() => {
    if (!isNew) return;
    const cycle = () => {
      setNewList((prev) => {
        if (prev.length === 0) return prev;
        const next = [...prev];
        const last = next.pop()!;
        next.unshift(last);
        newListRef.current = next;
        return next;
      });
    };
    const schedule = () => {
      const delay = 3000 + Math.random() * 5000;
      const id = setTimeout(() => {
        cycle();
        schedule();
      }, delay);
      return id;
    };
    const id = schedule();
    return () => clearTimeout(id);
  }, [isNew]);

  const [hotList, setHotList] = useState<Product[]>(items);
  const viewsRef = useRef<Record<string, number>>({});

  useEffect(() => {
    if (!isHot) return;
    items.forEach((p) => {
      if (viewsRef.current[p.id] === undefined) viewsRef.current[p.id] = Math.floor(Math.random() * 50) + 10;
    });

    const updateHot = () => {
      items.forEach((p) => {
        if (Math.random() > 0.4) viewsRef.current[p.id] += Math.floor(Math.random() * 8) + 1;
      });
      const sorted = [...items].sort((a, b) => (viewsRef.current[b.id] || 0) - (viewsRef.current[a.id] || 0));
      const count = 4 + Math.floor(Math.random() * 3);
      setHotList(sorted.slice(0, count));
    };

    updateHot();
    const schedule = () => {
      const delay = 15000 + Math.random() * 45000;
      const id = setTimeout(() => {
        updateHot();
        schedule();
      }, delay);
      return id;
    };
    const id = schedule();
    return () => clearTimeout(id);
  }, [isHot, items]);

  const baseItems = isNew ? newList : isHot ? hotList : items;

  const filtered = baseItems.filter((p) => {
    if (typeFilter !== "all" && p.type !== typeFilter) return false;
    if (colorFilter !== "all" && !p.colors.some((c) => c.name.toLowerCase().includes(colorFilter))) return false;
    const price = getCurrentPrice(p);
    if (minPrice && price < parseFloat(minPrice)) return false;
    if (maxPrice && price > parseFloat(maxPrice)) return false;
    return true;
  });

  return (
    <div className="flex flex-col min-w-[300px] md:min-w-[320px] flex-1 r2r-terminal-column terminal-bg rough-border overflow-hidden relative">
      <div className="flex items-center justify-between px-3 py-2.5 sticky top-0 bg-[#111]/95 backdrop-blur-sm z-10 border-b border-white/5">
        <h2 className="text-base font-marker text-green-400 tracking-wide">{title}</h2>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="text-xs px-2.5 py-1 rough-border hover:bg-white/10 transition-colors"
        >
          Filters
        </button>
      </div>

      {showFilters && (
        <div className="absolute z-40 top-11 right-2 w-64 bg-zinc-900/95 backdrop-blur-md rough-border p-4 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex justify-between items-center mb-3">
            <span className="font-marker text-sm">Filters</span>
            <button onClick={() => setShowFilters(false)} className="text-sm opacity-70 hover:opacity-100">✕</button>
          </div>
          <div className="space-y-3 text-sm">
            <div>
              <label className="block mb-1 text-xs opacity-60">Type</label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full bg-black/70 border border-white/15 rounded px-2 py-1.5 text-xs focus:outline-none focus:border-green-400/50"
              >
                <option value="all">All</option>
                <option value="hoodie">Hoodie</option>
                <option value="tshirt">Tee</option>
                <option value="hat">Hat</option>
                <option value="case">Case</option>
                <option value="toy">Toy</option>
              </select>
            </div>
            <div>
              <label className="block mb-1 text-xs opacity-60">Color</label>
              <select
                value={colorFilter}
                onChange={(e) => setColorFilter(e.target.value)}
                className="w-full bg-black/70 border border-white/15 rounded px-2 py-1.5 text-xs focus:outline-none focus:border-green-400/50"
              >
                <option value="all">All</option>
                <option value="black">Black</option>
                <option value="green">Green</option>
                <option value="red">Red</option>
                <option value="white">White</option>
              </select>
            </div>
            <div>
              <label className="block mb-1 text-xs opacity-60">Price</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="w-full bg-black/70 border border-white/15 rounded px-2 py-1.5 text-xs focus:outline-none focus:border-green-400/50"
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full bg-black/70 border border-white/15 rounded px-2 py-1.5 text-xs focus:outline-none focus:border-green-400/50"
                />
              </div>
            </div>
            <button
              onClick={() => setShowFilters(false)}
              className="w-full mt-1 rough-border py-1.5 text-green-400 text-xs hover:bg-green-500/20 transition-colors"
            >
              Apply
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto bg-black/20">
        {filtered.length === 0 ? (
          <div className="p-6 text-center text-sm opacity-40">No items match filters</div>
        ) : (
          filtered.map((p) => <ProductRow key={p.id} product={p} />)
        )}
      </div>
    </div>
  );
}

export default function ShopPage() {
  const newCol = products.filter((p) => p.category === "new" || true).slice(0, 6);
  const hotPool = products;
  const bestSellers = products.filter((p) => p.category === "best-sellers");

  const [activeTab, setActiveTab] = useState<"new" | "hot" | "best">("new");

  return (
    <div className="flex flex-col bg-black">
      {/* Mobile tabs */}
      <div className="md:hidden flex border-b border-white/10">
        <button
          onClick={() => setActiveTab("new")}
          className={`flex-1 py-3 text-sm font-marker ${activeTab === "new" ? "text-green-400 border-b-2 border-green-400" : "opacity-60"}`}
        >
          New Collection
        </button>
        <button
          onClick={() => setActiveTab("hot")}
          className={`flex-1 py-3 text-sm font-marker ${activeTab === "hot" ? "text-green-400 border-b-2 border-green-400" : "opacity-60"}`}
        >
          Hot Items
        </button>
        <button
          onClick={() => setActiveTab("best")}
          className={`flex-1 py-3 text-sm font-marker ${activeTab === "best" ? "text-green-400 border-b-2 border-green-400" : "opacity-60"}`}
        >
          Best Sellers
        </button>
      </div>

      {/* Desktop: side by side */}
      <div className="hidden md:flex flex-1 gap-4 p-4 overflow-x-auto w-full max-w-[1800px] mx-auto">
        <Column title="New Collection" items={newCol} isNew />
        <Column title="Hot Items" items={hotPool} isHot />
        <Column title="Best Sellers" items={bestSellers} />
      </div>

      {/* Mobile: single column based on tab */}
      <div className="md:hidden flex-1 p-3">
        {activeTab === "new" && <Column title="New Collection" items={newCol} isNew />}
        {activeTab === "hot" && <Column title="Hot Items" items={hotPool} isHot />}
        {activeTab === "best" && <Column title="Best Sellers" items={bestSellers} />}
      </div>
    </div>
  );
}
