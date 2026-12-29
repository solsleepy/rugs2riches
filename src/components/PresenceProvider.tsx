"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useBasket } from "@/components/BasketProvider";
import { useWatchlist } from "@/components/MarketShell";
import { useCatalogue } from "@/components/CatalogueProvider";
import { HEARTBEAT_INTERVAL_MS, ID_PATTERN, validCount, validInterest, type Presence } from "@/lib/presence";

const SESSION_KEY = "r2r-presence-session-v1";
const PresenceContext = createContext<Presence>({ status: "loading", count: null, interests: null });

function anonymousSessionId() {
  try {
    const saved = JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null");
    if (typeof saved?.id === "string" && ID_PATTERN.test(saved.id) && saved.expiresAt > Date.now()) return saved.id as string;
  } catch {}
  const id = typeof crypto.randomUUID === "function" ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("");
  try { localStorage.setItem(SESSION_KEY, JSON.stringify({ id, expiresAt: Date.now() + 24 * 60 * 60 * 1000 })); } catch {}
  return id;
}

export function PresenceProvider({ children, enabled = true }: { children: ReactNode; enabled?:boolean }) {
  const {getProduct,products} = useCatalogue();
  const [id, setId] = useState<string | null>(null);
  const [presence, setPresence] = useState<Presence>({ status: enabled?"loading":"unconfigured", count: null, interests: null });
  const pathname = usePathname();
  const { ids, ready } = useWatchlist();
  const { items } = useBasket();

  const viewing = pathname?.startsWith("/product/") ? pathname.split("/")[2] : null;
  const body = useMemo(() => JSON.stringify({
    id,
    viewing: viewing && getProduct(viewing) ? viewing : null,
    watchlist: [...ids].sort(),
    basket: [...new Set(items.filter(item => item.quantity > 0).map(item => item.productId))].sort(),
  }), [id, viewing, ids, items]);

  useEffect(() => {
    if(!enabled)return;
    try { setId(anonymousSessionId()); }
    catch { setPresence({ status: "unavailable", count: null, interests: null }); }
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !id || !ready) return;
    let cancelled = false;
    let configured = true;
    let busy = false;
    const abort = new AbortController();
    async function heartbeat() {
      if (cancelled || !configured || busy || document.visibilityState !== "visible") return;
      busy = true;
      try {
        const response = await fetch("/api/presence", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          cache: "no-store",
          signal: AbortSignal.any([abort.signal, AbortSignal.timeout(8000)]),
        });
        if (!response.ok) throw new Error("Presence unavailable");
        const data = await response.json();
        if (cancelled) return;
        if (data.status === "unconfigured") {
          configured = false;
          setPresence({ status: "unconfigured", count: null, interests: null });
        } else if (data.status === "live" && validCount(data.count) &&
          products.every(product => validInterest(data.interests?.[product.id]) && data.interests[product.id].total <= data.count)) {
          setPresence({ status: "live", count: data.count, interests: data.interests });
        } else {
          setPresence({ status: "unavailable", count: null, interests: null });
        }
      } catch {
        if (!cancelled) setPresence({ status: "unavailable", count: null, interests: null });
      } finally { busy = false; }
    }
    // A single site-wide heartbeat updates the footer and every Terminal row.
    // Debounce rapid navigation/cart changes; keep the existing 30-second refresh.
    const first = window.setTimeout(heartbeat, 200);
    const timer = window.setInterval(heartbeat, HEARTBEAT_INTERVAL_MS);
    document.addEventListener("visibilitychange", heartbeat);
    return () => {
      cancelled = true;
      abort.abort();
      window.clearTimeout(first);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", heartbeat);
    };
  }, [enabled,id, ready, body]);

  return <PresenceContext.Provider value={presence}>{children}</PresenceContext.Provider>;
}

export function usePresence() {
  return useContext(PresenceContext);
}
