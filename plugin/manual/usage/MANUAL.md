# Unofficial Longbridge Client Usage Manual

> **Third-Party Disclaimer**: This is an unofficial third-party open-source integration built on Longbridge's public OpenAPI. It is not produced by, endorsed by, or affiliated with Longbridge.

## 1. Three-Layer Read/Write Permission Isolation
This plugin strictly separates read-only queries from real-money trading writes:
1. **Method-level credential isolation (`node.secretBindings`)**:
   - `access_token` is injected **only** into read-only methods (`account_balance`, `stock_positions`, `fund_positions`, `quote`, `option_quote`, `candlesticks`, `depth`, `watchlist`, `static_info`, `today_orders`, `history_orders`, `estimate_max_purchase_quantity`, `health_check`).
   - `trade_access_token` is optional and injected **only** into write methods (`submit_order`, `replace_order`, `cancel_order`). Write methods **never** fall back to the read-only `access_token`.
2. **Explicit master trading switch (default OFF)**:
   - Users must explicitly enable "Enable Trading Writes" in plugin settings (`tradingEnabled: true`) before any write tool can execute. Otherwise the worker rejects with `TRADING_DISABLED`.
3. **Per-call host approval & confirmation discipline**:
   - `submit_order`, `replace_order`, and `cancel_order` declare `approval: "each-call"`.
   - Before calling any write tool, always restate the exact symbol, side, quantity, price, order type, and time-in-force (or order ID) to the user and wait for explicit confirmation. Prefer `estimate_max_purchase_quantity` or `submit_order(dry_run: true)` first when rehearsing.

## 2. Symbol Format (`ticker.region`)
- US stocks: `AAPL.US`, `NVDA.US`, `TSLA.US`
- US options: `TSLA270917C310000.US`, `AAPL261218P200000.US` (use `option_quote`; requires OPRA option quote permission on the Longbridge account)
- HK stocks: `700.HK`, `9988.HK`, `3690.HK`
- China A-shares: `600519.SH`, `000001.SZ`
- Singapore stocks: `D05.SG`

## 3. Common Error Codes
- `CREDENTIALS_MISSING`: Read-only credentials (`app_key`, `app_secret`, `access_token`) are not yet configured in plugin settings.
- `TRADING_DISABLED`: Master trading switch is OFF (default). Direct the user to plugin settings if they explicitly want to enable trading writes.
- `TRADE_CREDENTIALS_MISSING`: Trading switch is ON, but the separate `trade_access_token` has not been configured.
- `AUTH_FAILED`: Token is invalid or expired; refresh at `https://open.longbridge.com/`.
- `PERMISSION_DENIED`: Account lacks required market quote package (e.g. US OPRA option quotes) or API scope.
