"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { products, getCurrentPrice, getPreEventPrice, marketMoves, type Product } from "@/lib/products";
import { MARKET_CRASH_ACTIVE } from "@/lib/market-event";
import { StarButton } from "@/components/MarketShell";

type SortKey = "popular" | "price-low" | "price-high" | "change-up" | "change-down";
const sortOptions: { key: SortKey; label: string }[] = [
  { key: "popular", label: "Most popular" },
  { key: "price-low", label: "Lowest price" },
  { key: "price-high", label: "Highest price" },
  { key: "change-up", label: "Biggest % up" },
  { key: "change-down", label: "Biggest % down" },
];

function ListingRow({ product, rank }: { product: Product; rank: number }) {
  const move = marketMoves[product.id] ?? 0;
  const up = move >= 0;
  const remaining = Math.max(0, product.stock - product.sold);

  return (
    <div className="discover-row">
      <Link href={`/product/${product.id}`} className="r2r-row-link" aria-label={`View ${product.name}`} />
      <span className="discover-rank">{String(rank + 1).padStart(2, "0")}</span>
      <div className="discover-thumb">
        <Image src={product.image} alt={product.name} fill sizes="(max-width: 640px) 84px, (max-width: 900px) 96px, 116px" className="object-contain p-1.5" />
      </div>
      <div className="discover-name">
        <strong>{product.name}</strong>
        <span>{product.type.toUpperCase()} <i>·</i> {product.category.replace("-", " ").toUpperCase()}</span>
      </div>
      <div className="discover-stat discover-price">
        <span>{MARKET_CRASH_ACTIVE ? "CRASH PRICE" : "LAST PRICE"}</span>
        <strong>{MARKET_CRASH_ACTIVE && <del className="crash-was-price">${getPreEventPrice(product).toFixed(2)}</del>} ${getCurrentPrice(product).toFixed(2)}</strong>
      </div>
      <div className={`discover-stat discover-change ${up ? "is-up" : "is-down"}`}>
        <span>{MARKET_CRASH_ACTIVE ? "EVENT CHANGE" : "24H CHANGE"}</span>
        <strong>{up ? "+" : ""}{move.toFixed(2)}%</strong>
      </div>
      <div className="discover-stat discover-volume">
        <span>{MARKET_CRASH_ACTIVE ? "DEMO SOLD" : "UNITS SOLD"}</span>
        <strong>{product.sold.toLocaleString("en-GB")}</strong>
      </div>
      <div className="discover-stat discover-stock">
        <span>{MARKET_CRASH_ACTIVE ? "DEMO STOCK" : "AVAILABLE"}</span>
        <strong>{remaining}</strong>
      </div>
      <StarButton productId={product.id} className="r2r-discover-star" />
    </div>
  );
}

export default function DiscoverPage() {
  const [sort, setSort] = useState<SortKey>("popular");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");

  const visibleProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      const matchesCategory = category === "all" || product.type === category;
      const matchesQuery = product.name.toLowerCase().includes(query.toLowerCase());
      return matchesCategory && matchesQuery;
    });
    return [...filtered].sort((a, b) => {
      if (sort === "price-low") return getCurrentPrice(a) - getCurrentPrice(b);
      if (sort === "price-high") return getCurrentPrice(b) - getCurrentPrice(a);
      if (sort === "change-up") return (marketMoves[b.id] ?? 0) - (marketMoves[a.id] ?? 0);
      if (sort === "change-down") return (marketMoves[a.id] ?? 0) - (marketMoves[b.id] ?? 0);
      return b.sold - a.sold;
    });
  }, [sort, category, query]);

  return (
    <main className="discover-shell">
      <section className="discover-intro">
        <div>
          <div className="eyebrow"><span className="eyebrow-rule" /> THE OPEN MARKET / R2R</div>
          <h1>DISCOVER<span>.</span></h1>
          <p>Every listing. Every move. Find your next position.</p>
        </div>
        <div className="discover-market-status"><i className="status-dot" /><span>{MARKET_CRASH_ACTIVE ? "MARKET CRASH" : "MARKET OPEN"}</span><small>CATALOGUE / {String(products.length).padStart(2, "0")} LISTINGS</small></div>
      </section>

      <section className="discover-controls">
        <div className="discover-control-top">
          <label className="discover-search">
            <span>⌕</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search listings..." aria-label="Search listings" />
          </label>
          <label className="discover-category">
            <span>ASSET TYPE</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">All listings</option>
              <option value="hoodie">Hoodies</option>
              <option value="tshirt">T-shirts</option>
              <option value="hat">Hats</option>
              <option value="case">Accessories</option>
              <option value="toy">Collectibles</option>
            </select>
          </label>
        </div>
        <div className="discover-sort">
          <span className="sort-label">SORT BY</span>
          {sortOptions.map((option) => (
            <button key={option.key} onClick={() => setSort(option.key)} className={sort === option.key ? "selected" : ""}>
              {option.label}
            </button>
          ))}
        </div>
      </section>

      <section className="discover-list-section">
        <div className="discover-list-head">
          <span>RANK / LISTING</span><span>MARKET DATA</span><span>{visibleProducts.length} RESULTS</span>
        </div>
        <div className="discover-list">
          {visibleProducts.length ? visibleProducts.map((product, index) => (
            <ListingRow key={product.id} product={product} rank={index} />
          )) : <div className="discover-empty">NO LISTINGS MATCH YOUR SEARCH.</div>}
        </div>
        <div className="discover-list-foot"><span>END OF CURRENT LISTINGS</span><span>R2R MARKET / 001</span></div>
      </section>

      <p className="r2r-discover-disclaimer">SIMULATED MARKET MOVES · NOT LIVE FINANCIAL DATA</p>
    </main>
  );
}
