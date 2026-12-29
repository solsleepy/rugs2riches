"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePresence } from "@/components/PresenceProvider";

export default function ProductInterestBadge({ productId, onInteraction }: {
  productId: string;
  onInteraction: (reason: string, active: boolean) => void;
}) {
  const presence = usePresence();
  const interest = presence.status === "live" ? presence.interests?.[productId] : undefined;
  const id = useId();
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0, width: 210 });
  const reason = "interest:" + productId;
  const unavailable = presence.status === "unconfigured" ? "Live interest not connected" : presence.status === "loading" ? "Connecting to live interest" : "Live interest temporarily unavailable";

  const show = () => {
    const rect = anchor.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(216, window.innerWidth - 24);
    const height = interest ? 145 : 90;
    setPosition({
      width,
      left: Math.max(12, Math.min(window.innerWidth - width - 12, rect.left + rect.width / 2 - width / 2)),
      top: Math.max(12, Math.min(window.innerHeight - height - 12, rect.top - height - 8 >= 12 ? rect.top - height - 8 : rect.bottom + 8)),
    });
    setOpen(true);
  };

  useEffect(() => {
    onInteraction(reason, open);
    return () => onInteraction(reason, false);
  }, [onInteraction, reason, open]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const outside = (event: PointerEvent) => {
      if (!anchor.current?.contains(event.target as Node)) close();
    };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [open]);

  return <>
    <button
      ref={anchor} type="button" className="r2r-compact-pill r2r-interest-badge"
      data-interest-product={productId}
      aria-label={interest ? `${interest.total} active interested browsers: ${interest.viewing} viewing, ${interest.watchlist} watchlisted, ${interest.basket} in basket` : unavailable}
      aria-expanded={open} aria-describedby={open ? id : undefined}
      onPointerDown={event => {
        if (event.pointerType === "touch") {
          event.preventDefault();
          event.stopPropagation();
          show();
        }
      }}
      onPointerEnter={event => { if (event.pointerType === "mouse" || event.pointerType === "pen") show(); }}
      onPointerLeave={event => { if (event.pointerType !== "touch") setOpen(false); }}
      onFocus={event => { if (event.currentTarget.matches(":focus-visible")) show(); }}
      onBlur={() => { if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) setOpen(false); }}
      onClick={event => {
        event.preventDefault();
        event.stopPropagation();
        show();
      }}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.6"/>
      </svg>
      <span data-interest-count>{interest ? interest.total.toLocaleString("en-GB") : "—"}</span>
    </button>
    {open && typeof document !== "undefined" && createPortal(
      <div id={id} role="tooltip" className="r2r-interest-tooltip" style={position}>
        <strong>ACTIVE INTEREST {interest ? `· ${interest.total}` : ""}</strong>
        {interest ? <>
          <dl>
            <div><dt>Viewing listing</dt><dd>{interest.viewing}</dd></div>
            <div><dt>On watchlist</dt><dd>{interest.watchlist}</dd></div>
            <div><dt>In basket</dt><dd>{interest.basket}</dd></div>
          </dl>
          <small>Unique active browsers in the last 90s. Categories can overlap.</small>
        </> : <small>{unavailable}. No estimate is shown.</small>}
      </div>, document.body)}
  </>;
}
