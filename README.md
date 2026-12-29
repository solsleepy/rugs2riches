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

The storefront currently uses the original interactive five-minute demo candles.
Changing quantity previews the last candle's move; adding to the basket pumps
the candle and settles its close while retaining its upper wick. The chart and
sample history are illustrative only and never change catalogue or checkout prices.
No automatic simulated transactions are generated. The activity panel displays
only this session's demo basket additions, not paid orders.

The previous provider-neutral aggregation engine in `src/lib/market-chart.ts`
is retained for future integration but not used by the product page. If real order
data is connected, persist verified paid-order and catalogue-price events
server-side and reconcile duplicate or late events before aggregating them.

## Active product interest

The Terminal eye badge combines active product-page views, watchlist memberships
and basket memberships. A single shared browser heartbeat refreshes all counts
and the footer every 30 seconds, and when the active listing, basket or watchlist
changes. Anonymous browser identifiers are deduplicated across signals and tabs;
each category is a recent signal within 90 seconds, so categories can overlap.
Only aggregate counts are sent back to the storefront. Idle data expires within
three minutes; there is no customer identification or permanent interest history.
Offline watchlists are not included. Preview and production use separate keys.
One sorted set per environment keeps each heartbeat to four Redis subcommands
plus the script invocation; monitor free-plan consumption before public launch.

Both the eye badge and footer require the same Upstash Redis REST environment
variables described above. Until configured, the UI displays a dash (not a
fabricated number). Real account-level watchlists will require a customer backend.

## Shopify commerce preview

The storefront uses the existing Rugs2Riches UI and the Shopify Storefront GraphQL API (2026-10). Product data is normalized into the site's provider-neutral catalogue and variant model. The imported Shopify catalogue snapshot is only a presentation fallback if the Shopify channel is locked/unavailable. Checkout fails closed in that case; it never creates a fake order.

For a private headless development storefront, install Shopify's Headless sales channel, create a storefront, publish the intended products to that channel, and configure one of these server-side environment variables for the protected Vercel preview (not a NEXT_PUBLIC variable):
- `SHOPIFY_STOREFRONT_PRIVATE_TOKEN` (preferred, header Shopify-Storefront-Private-Token)
- `SHOPIFY_STOREFRONT_PUBLIC_TOKEN` (optional alternative)

Store domain: `mvwh73-tj.myshopify.com`. Keep the online store lock in place until the merchant explicitly approves launch. Confirm channel availability and payment/shipping configuration independently. No Admin API token is required in the Next.js application. Do not commit tokens.

The catalogue revalidates every 60 seconds and checkout reads fresh product variants, verifies all cart lines and quantities, and hands off to Shopify's hosted checkout. GBP prices are sourced from Shopify. The local interactive candlesticks are clearly marked illustrative and never affect product or checkout pricing. Paid-order/leaderboard history is not yet integrated.

Tests: existing `node --test tests/*.test.mjs`, plus `node --import tsx --test tests/shopify-commerce.test.ts` with the tsx loader installed.

### Production catalogue preview

Both public projects use a separate Shopify Headless storefront public token saved as a server-only Vercel secret in Production. The protected testing branch has its own token. Shopify is the catalogue source of truth: the Storefront API data revalidates every 60 seconds; image and variant changes appear on subsequent page requests without a code deployment. The committed snapshot is only a fallback if Shopify is unreachable.

Production checkout is independently gated and fails closed unless the owner explicitly enables `R2R_ENABLE_PUBLIC_CHECKOUT=1` on the production deployment. The public site can browse the live catalogue and build a local basket, but cannot create a Shopify cart while checkout is disabled. The optional active-browser counters remain disabled on public production until privacy and abuse controls are ready; protected preview counters continue working.
