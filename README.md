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

## Product chart demo

The product chart uses `src/lib/market-chart.ts` for timestamp-aligned candles at
1m, 5m, 1h, 4h and 1d (UTC). All timeframes aggregate the same deterministic,
four-second simulated buy/sell ticks, bounded to ±0.4% of the catalogue price.
These ticks never modify the basket, stock, order history or checkout quote.

The candle aggregator accepts tagged provider-neutral price ticks; a future
integration should persist verified paid-order and catalogue-price events in a
server-side store, reconcile duplicate/late events, and keep synthetic activity
separately labelled rather than reporting it as customer demand.
