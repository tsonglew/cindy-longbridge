# 长桥 OpenAPI 第三方客户端（Cindy 插件）

> **非官方声明**：本插件为**非官方第三方开源集成**，基于长桥公开 OpenAPI 构建，**非长桥官方出品，与长桥（Longbridge / LongPort）无任何隶属或授权关系**。

默认仅启用只读查询，并通过**三层权限隔离**按需开启交易写操作。

## 支持能力

### 只读查询（默认可用）
- **持仓与账户**：`account_balance`（账户资产与现金余额）、`stock_positions`（股票持仓）、`fund_positions`（基金持仓）。
- **行情数据**：`quote`（实时/盘前盘后/夜盘报价）、`option_quote`（期权实时报价：最新价、IV、历史波动率、未平仓合约数、行权价、到期日等；美股期权需账号开通 OPRA 行情权限）、`candlesticks`（K 线）、`depth`（盘口深度）、`watchlist`（自选股）、`static_info`（基础静态信息）。
- **订单与试算**：`today_orders`（当日订单）、`history_orders`（历史订单）、`estimate_max_purchase_quantity`（最大可买/可卖数量试算）。

### 交易写操作（默认关闭・三层隔离）
- `submit_order`（提交订单，支持 `dry_run: true` 演练）、`replace_order`（改单）、`cancel_order`（撤单）。
- **三层安全隔离**：
  1. **凭证方法级隔离**：只读 `access_token` 仅注入只读方法；交易写操作必须单独配置可选的 `trade_access_token`，绝不回退复用只读 Token。
  2. **显式交易总开关**：设置页「启用交易写操作」默认关闭，未开启时所有写请求直接被 `TRADING_DISABLED` 拒绝。
  3. **逐次调用确认**：三个写工具均声明 `approval: "each-call"`，调用前需完整复述订单要素并经用户明确确认。

## 配置步骤
1. 前往 [open.longbridge.com](https://open.longbridge.com/) 获取 `App Key`、`App Secret` 与只读 `Access Token`。
2. 在 Cindy 插件详情页填写上述三项基础凭证，即可使用全部只读能力。
3. 如确需下单/改单/撤单，请在设置页显式开启「启用交易写操作」并单独保存 `Trade Access Token`（强烈建议先开启模拟盘模式测试）。
