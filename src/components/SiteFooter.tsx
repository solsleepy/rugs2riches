"use client";

import { useEffect, useState, type ReactNode } from "react";

type SocialName = "Instagram" | "X" | "TikTok" | "Discord";
const socials: { name: SocialName; url: string | undefined }[] = [
  { name: "Instagram", url: process.env.NEXT_PUBLIC_R2R_INSTAGRAM_URL },
  { name: "X", url: process.env.NEXT_PUBLIC_R2R_X_URL || "https://x.com/getRugs2Riches" },
  { name: "TikTok", url: process.env.NEXT_PUBLIC_R2R_TIKTOK_URL },
  { name: "Discord", url: process.env.NEXT_PUBLIC_R2R_DISCORD_URL },
];

function SocialIcon({ name }: { name: SocialName }) {
  let shape: ReactNode;
  switch (name) {
    case "Instagram":
      shape = <><rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="12" cy="12" r="3.8"/><circle cx="17.2" cy="6.8" r=".7" fill="currentColor" stroke="none"/></>;
      break;
    case "X":
      shape = <path d="M4 4h4.5l11.5 16h-4.5L4 4Zm15.5 0L4.5 20"/>;
      break;
    case "TikTok":
      shape = <path d="M14 3v12a4.4 4.4 0 1 1-4.4-4.4h.6M14 3c.5 3.3 2.7 5.4 5.8 5.4"/>;
      break;
    case "Discord":
      shape = <><path d="M7 6 4.5 7.5C3 10.5 2.5 14 3.3 17l4.2 2 1.2-2.1M17 6l2.5 1.5c1.5 3 2 6.5 1.2 9.5l-4.2 2-1.2-2.1M7 6l2.1-.5.7 1.2h4.4l.7-1.2L17 6M7 16c3.2 1.8 6.8 1.8 10 0"/><circle cx="9" cy="12.5" r="1" fill="currentColor"/><circle cx="15" cy="12.5" r="1" fill="currentColor"/></>;
      break;
  }
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{shape}</svg>;
}

function safeSocialUrl(url?: string) {
  try { return url && new URL(url).protocol === "https:" ? url : undefined; } catch { return undefined; }
}

type Presence = { status: "loading" | "live" | "unconfigured" | "unavailable"; count: number | null };
const SESSION_KEY = "r2r-presence-session-v1";
const ID_PATTERN = /^(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i;

function anonymousSessionId() {
  // A short-lived random browser identifier deduplicates open tabs; no account or IP data is sent.
  try {
    const saved = JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null");
    if (typeof saved?.id === "string" && ID_PATTERN.test(saved.id) && saved.expiresAt > Date.now()) return saved.id as string;
  } catch {}
  const id = typeof crypto.randomUUID === "function" ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  try { localStorage.setItem(SESSION_KEY, JSON.stringify({ id, expiresAt: Date.now() + 24 * 60 * 60 * 1000 })); } catch {}
  return id;
}

export function SiteFooter() {
  const [presence, setPresence] = useState<Presence>({ status: "loading", count: null });
  useEffect(() => {
    let cancelled = false;
    let configured = true;
    let busy = false;
    let id: string;
    try { id = anonymousSessionId(); } catch { setPresence({ status: "unavailable", count: null }); return; }
    const heartbeat = async () => {
      if (cancelled || !configured || busy || document.visibilityState !== "visible") return;
      busy = true;
      try {
        const response = await fetch("/api/presence", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id }),
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) throw new Error("Presence unavailable");
        const data = await response.json();
        if (cancelled) return;
        if (data.status === "unconfigured") {
          configured = false;
          setPresence({ status: "unconfigured", count: null });
        } else if (data.status === "live" && Number.isSafeInteger(data.count) && data.count >= 0) {
          setPresence({ status: "live", count: data.count });
        } else {
          setPresence({ status: "unavailable", count: null });
        }
      } catch {
        if (!cancelled) setPresence({ status: "unavailable", count: null });
      } finally {
        busy = false;
      }
    };
    void heartbeat();
    const timer = window.setInterval(heartbeat, 30_000);
    document.addEventListener("visibilitychange", heartbeat);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", heartbeat);
    };
  }, []);

  const isLive = presence.status === "live";
  const statusText = isLive ? "Active anonymous browser sessions in the last 90 seconds" : presence.status === "unconfigured" ? "Live count not connected yet" : presence.status === "loading" ? "Connecting to visitor count" : "Live visitor count temporarily unavailable";

  return (
    <footer className="r2r-status-footer" aria-label="Brand socials and site status">
      <div className="r2r-status-inner">
        <div className="r2r-footer-socials" aria-label="Brand social pages">
          <span className="r2r-footer-label">SOCIALS</span>
          {socials.map(({ name, url }) => {
            const href = safeSocialUrl(url);
            return href ? (
              <a key={name} className="r2r-social-icon" href={href} target="_blank" rel="noopener noreferrer" aria-label={`Rugs2Riches on ${name}`} title={name}><SocialIcon name={name}/></a>
            ) : (
              <span key={name} className="r2r-social-icon is-unconfigured" aria-label={`${name} link not configured`} title={`${name} link coming soon`}><SocialIcon name={name}/></span>
            );
          })}
        </div>
        <span className="r2r-footer-copyright">© 2026 RUGS<span>2</span>RICHES</span>
        <div className={`r2r-footer-presence ${isLive ? "is-live" : ""}`} title={statusText} aria-label={isLive ? `${presence.count} online. ${statusText}` : statusText}>
          <i className="r2r-presence-dot"/><span className="r2r-footer-online-label">ONLINE</span>
          <b>{isLive ? presence.count!.toLocaleString("en-GB") : "—"}</b>
          {!isLive && <small>{presence.status === "loading" ? "CONNECTING" : presence.status === "unconfigured" ? "NOT CONNECTED" : "UNAVAILABLE"}</small>}
        </div>
      </div>
    </footer>
  );
}
