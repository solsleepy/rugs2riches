"use client";

import ModelSelect from "@/components/ModelSelect";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { getCurrentPrice, marketMoves, type Product, type CommerceVariant } from "@/lib/products";
import { isValidBasketSize } from "@/lib/basket";
import { useBasket } from "@/components/BasketProvider";
import { useCatalogue } from "@/components/CatalogueProvider";
import ProductInterestBadge from "@/components/ProductInterestBadge";
import { StarButton } from "@/components/MarketShell";

type PauseChange = (reason: string, active: boolean) => void;

function ProductRow({ product, onInteraction }: { product: Product; onInteraction: PauseChange }) {
  const { addItem } = useBasket();
  const router = useRouter();
  const productHref = `/product/${product.id}`;
  const controlPointer = useRef(false);

  const openListing = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target;
    // Keep the preview, star, info and quick-buy controls independent, including their portals.
    if (controlPointer.current || event.defaultPrevented || !(target instanceof Element) || !event.currentTarget.contains(target) || target.closest("button, a, [data-row-action]")) return;
    if (window.getSelection()?.toString()) return;
    router.push(productHref);
  };
  const [hovered, setHovered] = useState(false);
  const [tapPreview, setTapPreview] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [pickerPos, setPickerPos] = useState({ top: 0, left: 0, width: 270 });
  const [added, setAdded] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animationTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [showDesc, setShowDesc] = useState(false);
  const [popupPos, setPopupPos] = useState({ top: 0, left: 0, size: 0 });
  const [descPos, setDescPos] = useState({ top: 0, left: 0 });
  const [shaking, setShaking] = useState(false);
  const [bursting, setBursting] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const iconRef = useRef<HTMLButtonElement>(null);
  const descRef = useRef<HTMLButtonElement>(null);
  const buyRef = useRef<HTMLButtonElement>(null);
  const price = getCurrentPrice(product);
  const remaining = Math.max(0, product.stock - product.sold);
  const move = marketMoves[product.id] ?? 0;
  const hasSizes = product.variants.length > 1 || Boolean(product.variants[0]?.size);
  const chosen = product.variants.find(v=>v.id===selectedSize);
  const sizesLabel = product.variants.length > 1 ? product.variants.length + " options" : null;
  const typeLabel = ({ hoodie: "Hoodie", tshirt: "Tee", hat: "Hat", case: "Case", toy: "Collectible", accessory: "Accessory" })[product.type];
  const pauseKey = "row:" + product.id;

  useEffect(() => {
    onInteraction(pauseKey, pickerOpen || (hovered && tapPreview));
    return () => onInteraction(pauseKey, false);
  }, [onInteraction, pauseKey, pickerOpen, hovered, tapPreview]);

  useEffect(() => () => {
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    animationTimers.current.forEach(clearTimeout);
  }, []);

  const positionPicker = useCallback(() => {
    const rect = buyRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(294, window.innerWidth - 24);
    const height = pickerRef.current?.offsetHeight || 206;
    const availableBelow = window.innerHeight - rect.bottom - 12;
    const idealTop = availableBelow >= height + 8 ? rect.bottom + 8 : rect.top - height - 8;
    setPickerPos({
      width,
      left: Math.max(12, Math.min(window.innerWidth - width - 12, rect.right - width)),
      top: Math.max(12, Math.min(window.innerHeight - height - 12, idealTop)),
    });
  }, []);

  const closePicker = useCallback((restoreFocus = false) => {
    setPickerOpen(false);
    onInteraction(pauseKey, false);
    if (restoreFocus) buyRef.current?.focus({ preventScroll: true });
  }, [onInteraction, pauseKey]);

  useEffect(() => {
    if (!pickerOpen) return;
    positionPicker();
    pickerRef.current?.querySelector<HTMLElement>("[data-size-option]")?.focus({ preventScroll: true });
    const outside = (event: PointerEvent) => {
      const node = event.target as Node;
      if (!pickerRef.current?.contains(node) && !buyRef.current?.contains(node)) closePicker();
    };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { event.preventDefault(); closePicker(true); } };
    const reposition = () => positionPicker();
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [pickerOpen, closePicker, positionPicker]);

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
    const next = window.matchMedia("(hover: hover) and (pointer: fine)").matches ? true : !showDesc;
    setShowDesc(next);
    if (next) requestAnimationFrame(updateDescPos);
  };

  const addToBasket = (variant: CommerceVariant | undefined) => {
    if (!variant?.available) return;
    addItem({ productId: product.id, color: variant.color, size: variant.size });
    setAdded(true);
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    feedbackTimer.current = setTimeout(() => setAdded(false), 1400);
    setShaking(true);
    setBursting(true);
    setBurstKey((k) => k + 1);
    animationTimers.current.forEach(clearTimeout);
    animationTimers.current = [
      setTimeout(() => setShaking(false), 350),
      setTimeout(() => setBursting(false), 600),
    ];
  };

  const handleBuy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!remaining) return;
    if (hasSizes) {
      if (pickerOpen) { closePicker(); return; }
      setSelectedSize(null);
      positionPicker();
      onInteraction(pauseKey, true);
      setPickerOpen(true);
      return;
    }
    addToBasket(product.variants[0]);
  };

  const picker = pickerOpen ? createPortal(
    <div ref={pickerRef} className="r2r-quick-picker" role="dialog" aria-label={`Choose options for ${product.name}`}
      style={pickerPos} data-row-action onClick={(e) => e.stopPropagation()}>
      <div className="r2r-picker-heading"><span>SELECT OPTIONS</span><button type="button" aria-label="Close options picker" onClick={() => closePicker(true)}>×</button></div>
      <p>{product.name} <strong>£{(chosen?.price ?? price).toFixed(2)}</strong></p>
      {product.id === "iphone-case" ? (
        <ModelSelect value={selectedSize} onChange={setSelectedSize}
          options={product.variants.map(v=>({value:v.id,label:v.size||"Standard",available:v.available}))}/>
      ) : <div className="r2r-picker-sizes" role="group" aria-label="Available options">
        {product.variants.map(v => <button type="button" data-size-option key={v.id} disabled={!v.available} aria-pressed={selectedSize===v.id} onClick={()=>setSelectedSize(v.id)}>{[v.color==="Default"?null:v.color,v.size].filter(Boolean).join(" · ")||"Standard"}{!v.available?" (sold out)":""}</button>)}
      </div>}
      <button type="button" className="r2r-picker-confirm" disabled={!chosen?.available}
        onClick={() => { if (!chosen?.available) return; addToBasket(chosen); closePicker(true); }}>
        {chosen ? "ADD TO BASKET" : "CHOOSE AN OPTION"}
      </button>
      <Link className="r2r-picker-details" href={productHref} onClick={() => closePicker()}>View full listing →</Link>
    </div>, document.body
  ) : null;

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
    <div data-product-id={product.id} role="row" className={`r2r-compact-card ${shaking ? "shake" : ""}`} onPointerDownCapture={event => {
        controlPointer.current = event.target instanceof Element && Boolean(event.target.closest("button, a, [data-row-action]"));
      }} onClick={openListing}>
      <div className="r2r-compact-photo-col" role="cell">
        <div className="r2r-compact-photo-wrap">
          <button ref={iconRef} type="button" aria-label={`Preview ${product.name}`} aria-expanded={hovered}
            className="r2r-compact-photo r2r-product-backlight" onPointerEnter={handleImagePointerEnter}
            onPointerLeave={(e) => { if (e.pointerType !== "touch") setHovered(false); }}
            onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) { setTapPreview(false); updatePopupPos(); setHovered(true); } }}
            onBlur={() => { if (!tapPreview) setHovered(false); }} onClick={handleImageClick}>
            <Image src={product.image} alt={product.name} fill sizes="112px" className="object-contain p-1" unoptimized />
          </button>
          <StarButton productId={product.id} className="r2r-thumbnail-star" />
        </div>
        <span className="r2r-compact-photos"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9" r="1.6"/><path d="m4 16 5-4 4 3 3-5 4 4"/></svg>{product.images.length} {product.images.length === 1 ? "PHOTO" : "PHOTOS"}</span>
      </div>
      {imagePopup}
      <div className="r2r-compact-info" role="cell">
        <div>
          <div className="r2r-compact-title"><Link href={productHref}>{product.name}</Link>
            <span className={`r2r-compact-change ${move >= 0 ? "is-up" : "is-down"}`} title="Illustrative 24-hour price movement">{move >= 0 ? "+" : ""}{move.toFixed(2)}%</span></div>
          <div className="r2r-compact-category">{typeLabel}{product.id === "iphone-case" && <small> · iPhone 17/18</small>}</div>
        </div>
        <div className="r2r-compact-specs">
          {sizesLabel && <span className="r2r-compact-pill" title="Available options"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="m8 4 4 2 4-2 5 4-3 5-2-1v8H8v-8l-2 1-3-5z"/></svg>{sizesLabel}</span>}
          <span className="r2r-compact-pill" title="Paid-order data not connected"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 8h16l-1 13H5L4 8zm5 0V5a3 3 0 0 1 6 0v3"/><path d="m9 14 2 2 4-4"/></svg>Sales —</span>
          <ProductInterestBadge productId={product.id} onInteraction={onInteraction} />
          <button type="button" ref={descRef} className="r2r-compact-pill r2r-compact-info-button" aria-label={`Info about ${product.name}`} aria-expanded={showDesc}
            onMouseEnter={handleDescEnter} onMouseLeave={handleDescLeave} onFocus={handleDescEnter} onBlur={handleDescLeave} onClick={handleDescClick}>
            <span aria-hidden="true">i</span> Info
          </button>
        </div>
      </div>
      {descPopup}
      {burstParticles}
      <div className="r2r-compact-market-cell" role="cell">
      <button ref={buyRef} type="button" className="r2r-compact-buy" disabled={!remaining}
        aria-label={hasSizes ? `Select options for ${product.name}` : `Buy ${product.name}`}
        aria-haspopup={hasSizes ? "dialog" : undefined} aria-expanded={hasSizes ? pickerOpen : undefined} onClick={handleBuy}>
        <svg aria-hidden="true" className={`r2r-compact-spark ${move >= 0 ? "is-up" : "is-down"}`} viewBox="0 0 198 118" preserveAspectRatio="none" fill="none">
          <path d="M0 26h198M0 49h198M0 72h198M0 95h198" stroke="#9ab5a2" strokeOpacity=".08" strokeDasharray="2 4"/>
          <path d={move >= 0 ? "M0 90 14 83 24 89 38 72 50 80 64 58 76 64 88 48 100 60 115 39 128 46 141 28 155 38 169 20 184 28 198 12" : "M0 38 12 28 24 40 38 31 50 49 64 43 76 59 88 52 100 70 115 56 128 74 141 68 155 84 169 73 184 92 198 81"} stroke="currentColor" strokeWidth="1.6" vectorEffect="non-scaling-stroke"/>
        </svg>
        <span className="r2r-compact-price"><small>PRICE</small><strong>{product.variants.some(v=>v.price!==price)?"FROM ":""}£{price.toFixed(2)}</strong></span>
        <span className="r2r-compact-stock"><small>STOCK</small><strong>{remaining ? "IN STOCK" : "SOLD OUT"}</strong></span>
        <span className="r2r-compact-buy-bottom"><small>24H · DEMO</small><span className="r2r-compact-buy-label"><svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M9 0 2 9h5l-1 7 8-10H9z"/></svg>{!remaining ? "SOLD OUT" : added ? "ADDED" : "BUY"}</span></span>
      </button>
      </div>
      {picker}
    </div>
  );
}

function Column({ title, items, isNew, isHot, paused, pausedRef, onPause, instance }: {
  title: string; items: Product[]; isNew?: boolean; isHot?: boolean;
  paused: boolean; pausedRef: React.RefObject<boolean>; onPause: PauseChange; instance: string;
}) {
  const pause = useCallback((reason: string, active: boolean) => onPause(instance + ":" + reason, active), [instance, onPause]);
  const touchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (touchTimer.current) clearTimeout(touchTimer.current);
    ["hover", "focus", "touch"].forEach(reason => pause(reason, false));
  }, [pause]);
  const releaseTouch = () => {
    if (touchTimer.current) clearTimeout(touchTimer.current);
    touchTimer.current = setTimeout(() => pause("touch", false), 450);
  };
  const [typeFilter, setTypeFilter] = useState("all");
  const [colorFilter, setColorFilter] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const [newList, setNewList] = useState<Product[]>(items);


  useEffect(() => {
    if (!isNew) return;
    const cycle = () => {
      setNewList((prev) => {
        if (pausedRef.current || prev.length === 0) return prev;
        const next = [...prev];
        const last = next.pop()!;
        next.unshift(last);

        return next;
      });
    };
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        if (!pausedRef.current) cycle();
        schedule();
      }, 3000 + Math.random() * 5000);
    };
    schedule();
    return () => clearTimeout(timer);
  }, [isNew, pausedRef]);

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
      setHotList(prev => pausedRef.current ? prev : sorted.slice(0, count));
    };

    if (!pausedRef.current) updateHot();
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        if (!pausedRef.current) updateHot();
        schedule();
      }, 15000 + Math.random() * 45000);
    };
    schedule();
    return () => clearTimeout(timer);
  }, [isHot, items, pausedRef]);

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
    <div className="flex flex-col min-w-[300px] md:min-w-[320px] flex-1 r2r-terminal-column r2r-terminal-table overflow-hidden relative">
      <div className="r2r-terminal-table-toolbar">
        <div className="r2r-table-title">
          <div className="r2r-table-kicker"><span className="r2r-table-led" aria-hidden="true"/> R2R / TERMINAL <span className="r2r-table-dot">·</span> {String(filtered.length).padStart(2, "0")} LISTINGS</div>
          <h2>{title} {paused && <small className="r2r-paused-label" role="status">(Paused)</small>}</h2>
        </div>
        <button type="button" onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters} className="r2r-terminal-filter">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14"/><circle cx="7" cy="5" r="2" fill="currentColor" stroke="none"/><circle cx="13" cy="10" r="2" fill="currentColor" stroke="none"/><circle cx="8" cy="15" r="2" fill="currentColor" stroke="none"/></svg> Filters
        </button>
      </div>

      {showFilters && (
        <div className="absolute z-40 top-[63px] right-2 w-64 bg-zinc-900/95 backdrop-blur-md rough-border p-4 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200">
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
                <option value="toy">Toy</option><option value="accessory">Accessory</option>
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
                <option value="charcoal">Charcoal Grey</option>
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

      <div className="flex-1 overflow-y-auto r2r-compact-list r2r-terminal-table-scroll" role="table" aria-label={title + " listings"}
        onPointerEnter={(e) => { if (e.pointerType !== "touch") pause("hover", true); }}
        onPointerLeave={(e) => { if (e.pointerType !== "touch") pause("hover", false); }}
        onFocusCapture={(e) => pause("focus", (e.target as Element).matches(":focus-visible"))}
        onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) pause("focus", false); }}
        onPointerDownCapture={(e) => { if (e.pointerType === "touch") { if (touchTimer.current) clearTimeout(touchTimer.current); pause("touch", true); } }}
        onPointerUpCapture={releaseTouch} onPointerCancelCapture={releaseTouch}>
        <div className="r2r-table-columns" role="row">
          <span role="columnheader">PHOTO</span><span role="columnheader">LISTING / 24H</span><span role="columnheader">PRICE / BUY</span>
        </div>
        <div role="rowgroup" className="r2r-table-rows">
          {filtered.length === 0 ? (
            <div role="row" className="r2r-table-empty"><span role="cell">No items match filters</span></div>
          ) : (
            filtered.map((p) => <ProductRow key={p.id} product={p} onInteraction={pause} />)
          )}
        </div>
      </div>
    </div>
  );
}


export default function ShopPage() {
  const {products,live,checkoutEnabled} = useCatalogue();
  const newCol = useMemo(()=>products, [products]);
  const hotPool = products;
  const bestSellers = useMemo(()=>products.filter(p=>p.category==="best-sellers"),[products]);
  const [activeTab, setActiveTab] = useState<"new" | "hot" | "best">("new");
  const [paused, setPaused] = useState(false);
  const pauseReasons = useRef(new Set<string>());
  const pausedRef = useRef(false);
  const onPause = useCallback((reason: string, active: boolean) => {
    if (active) pauseReasons.current.add(reason);
    else pauseReasons.current.delete(reason);
    const next = pauseReasons.current.size > 0;
    if (pausedRef.current !== next) { pausedRef.current = next; setPaused(next); }
  }, []);
  const shared = { paused, pausedRef, onPause };

  return (
    <div className="flex flex-col r2r-terminal-workspace">
      {!checkoutEnabled && <div className="text-xs text-zinc-400 px-4 py-2 border-b border-white/10">{live?"LIVE CATALOGUE":"CATALOGUE PREVIEW"} · Checkout closed</div>}
      {/* Mobile tabs */}
      <div className="md:hidden flex border-b border-white/10">
        <button
          onClick={() => setActiveTab("new")}
          className={`flex-1 py-3 text-sm font-marker ${activeTab === "new" ? "text-green-400 border-b-2 border-green-400" : "opacity-60"}`}
        >
          New Collection {activeTab === "new" && paused && <small className="r2r-paused-label">(Paused)</small>}
        </button>
        <button
          onClick={() => setActiveTab("hot")}
          className={`flex-1 py-3 text-sm font-marker ${activeTab === "hot" ? "text-green-400 border-b-2 border-green-400" : "opacity-60"}`}
        >
          Hot Items {activeTab === "hot" && paused && <small className="r2r-paused-label">(Paused)</small>}
        </button>
        <button
          onClick={() => setActiveTab("best")}
          className={`flex-1 py-3 text-sm font-marker ${activeTab === "best" ? "text-green-400 border-b-2 border-green-400" : "opacity-60"}`}
        >
          Featured {activeTab === "best" && paused && <small className="r2r-paused-label">(Paused)</small>}
        </button>
      </div>

      {/* Desktop: side by side */}
      <div className="hidden md:flex flex-1 gap-4 p-4 overflow-x-auto w-full max-w-[1800px] mx-auto">
        <Column title="New Collection" items={newCol} isNew instance="desktop-new" {...shared} />
        <Column title="Hot Items" items={hotPool} isHot instance="desktop-hot" {...shared} />
        <Column title="Featured" items={bestSellers} instance="desktop-best" {...shared} />
      </div>

      {/* Mobile: single column based on tab */}
      <div className="md:hidden flex-1 p-3">
        {activeTab === "new" && <Column title="New Collection" items={newCol} isNew instance="mobile-new" {...shared} />}
        {activeTab === "hot" && <Column title="Hot Items" items={hotPool} isHot instance="mobile-hot" {...shared} />}
        {activeTab === "best" && <Column title="Featured" items={bestSellers} instance="mobile-best" {...shared} />}
      </div>
    </div>
  );
}
