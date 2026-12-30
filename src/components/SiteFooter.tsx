"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePresence } from "@/components/PresenceProvider";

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

export function SiteFooter() {
  const presence = usePresence();
  const isLive = presence.status === "live";
  const statusText = isLive ? "Active anonymous browser sessions in the last 90 seconds" : presence.status === "unconfigured" ? "Live count available in private preview only" : presence.status === "loading" ? "Connecting to visitor count" : "Live visitor count temporarily unavailable";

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
          <Link href="/contact" className="r2r-social-icon" aria-label="Contact Rugs2Riches" title="Contact"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></Link>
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
