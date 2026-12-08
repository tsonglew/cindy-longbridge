# Unofficial Longbridge Client for Cindy

> **Disclaimer**: This plugin is an **unofficial third-party open-source integration** built on Longbridge's public OpenAPI. It is **not** an official Longbridge product and has no affiliation with or endorsement from Longbridge.

A third-party Longbridge OpenAPI client for Cindy with **strict three-layer read/write permission isolation**.

## Capabilities

### Read-Only Portfolio, Orders & Market Data (Default)
- `account_balance`: Account net assets, total cash, buying power, margin status, and per-currency cash details.
- `stock_positions` / `fund_positions`: Stock and mutual fund holdings.
- `quote`: Batch real-time/latest quotes (including US pre/post/overnight quotes).
- `option_quote`: Batch real-time/latest option quotes (price, change, IV, historical volatility, open interest, strike, expiry, multiplier, type, direction, underlying; US options require OPRA permission).
- `candlesticks`: Historical K-line data (`1m` to `year`, `no_adjust` / `forward_adjust`, `intraday` / `all`).
- `depth` / `watchlist` / `static_info`: Order book depth, read-only watchlist groups, and security metadata.
- `today_orders` / `history_orders`: Query today's and historical orders.
- `estimate_max_purchase_quantity`: Estimate max cash/margin buy or sell quantity before placing an order.

### Permission-Isolated Trading Writes (Default OFF)
- `submit_order` (supports `dry_run: true`), `replace_order`, `cancel_order`.
- **Three-layer protection**:
  1. Separate optional `trade_access_token` bound **only** to write methods in `node.secretBindings` (never falls back to read-only `access_token`).
  2. Explicit master trading switch in settings (**OFF by default**).
  3. Per-call confirmation (`approval: "each-call"`) + paper trading guard recommendation.

## Setup
1. Visit [open.longbridge.com](https://open.longbridge.com/) and obtain `App Key`, `App Secret`, and a read-only `Access Token`.
2. Fill them into the plugin details page in Cindy.
3. Only if you explicitly need order placement/modification/cancellation, enable the trading switch and save a separate `Trade Access Token` (test with Paper Trading first).
