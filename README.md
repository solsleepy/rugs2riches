# Rugs2Riches

Trading style apparel e-commerce prototype.

## Features (prototype)
- Rough hand-drawn style matching the logos
- Shop page as trading terminal (3 columns)
- Product pages with candle chart + review icons
- Dynamic pricing based on stock sold (max +10%)
- Mock basket, leaderboard, payments

Deployed on Vercel.


## Global status footer

Configure the official HTTPS social profile URLs in Vercel (or `.env.local`):
- `NEXT_PUBLIC_R2R_INSTAGRAM_URL`
- `NEXT_PUBLIC_R2R_X_URL`
- `NEXT_PUBLIC_R2R_TIKTOK_URL`
- `NEXT_PUBLIC_R2R_DISCORD_URL`

Unconfigured icons remain inactive. Redeploy after changing public variables.

To enable the real visitor estimate, connect an Upstash Redis database and configure
`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` as server-only environment
variables (the equivalent `KV_REST_API_URL` and `KV_REST_API_TOKEN` are also accepted).
The status bar counts distinct anonymous browser sessions with a visible-tab heartbeat
in the last 90 seconds, not unique people. Open tabs in the same browser share a
short-lived random identifier. Counts refresh every 30 seconds, and idle Redis
presence data expires after three minutes. Preview and production counts are separated.
The footer shows an unavailable or unconnected state rather than fabricated numbers.

### Market Crash demo (isolated event)

The `feature/market-crash` Vercel Preview branch displays the event by default. Normal
and production builds remain unchanged unless the event is explicitly enabled.
Set `R2R_MARKET_CRASH_MODE=demo` for an event demonstration or `off` to disable it,
then rebuild. The public value is mapped at build time in `next.config.ts`.

The demo applies a shared 20% markdown to the regular demo price, in cents, across
home, Discover, Terminal, product, basket and checkout. Charts illustrate the
drop, but do not claim paid orders. It does not activate payments, real offers, stock
or any commercial sale. A real scheduled event must use an authenticated,
server-authoritative pricing/discount engine and provider checkout validation.
