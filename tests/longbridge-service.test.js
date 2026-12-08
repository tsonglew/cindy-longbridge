'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createLongbridgeService,
  PluginError,
  READ_METHODS,
  WRITE_METHODS,
} = require('../src/longbridge-service');

function makeDecimal(val) {
  return { toString: () => String(val) };
}

class MockDecimal {
  constructor(val) {
    this.val = String(val);
  }
  toString() {
    return this.val;
  }
}

class MockNaiveDate {
  constructor(year, month, day) {
    this.year = year;
    this.month = month;
    this.day = day;
  }
  toString() {
    return `${String(this.year).padStart(4, '0')}-${String(this.month).padStart(2, '0')}-${String(this.day).padStart(2, '0')}`;
  }
}

const READ_SECRETS = {
  app_key: 'test_app_key_1234',
  app_secret: 'test_app_secret_5678',
  access_token: 'readonly_access_token_9999',
};

const WRITE_SECRETS = {
  app_key: 'test_app_key_1234',
  app_secret: 'test_app_secret_5678',
  trade_access_token: 'trade_write_token_7777',
};

function createMockSdk(overrides = {}) {
  const captured = {
    fromApikeyArgs: null,
    calls: [],
  };

  const tradeApi = {
    async accountBalance(currency) {
      captured.calls.push({ method: 'accountBalance', args: [currency] });
      if (overrides.accountBalance) return overrides.accountBalance(currency);
      return [
        {
          currency: currency || 'HKD',
          totalCash: makeDecimal('125000.50'),
          netAssets: makeDecimal('380000.00'),
          buyPower: makeDecimal('210000.00'),
          maxFinanceAmount: makeDecimal('150000.00'),
          remainingFinanceAmount: makeDecimal('120000.00'),
          riskLevel: 1,
          marginCall: makeDecimal('0'),
          initMargin: makeDecimal('30000.00'),
          maintenanceMargin: makeDecimal('20000.00'),
          cashInfos: [
            {
              currency: 'HKD',
              withdrawCash: makeDecimal('50000.00'),
              availableCash: makeDecimal('75000.50'),
              frozenCash: makeDecimal('1000.00'),
              settlingCash: makeDecimal('0'),
            },
          ],
          frozenTransactionFees: [
            { currency: 'HKD', frozenTransactionFee: makeDecimal('15.50') },
          ],
        },
      ];
    },
    async stockPositions(symbols) {
      captured.calls.push({ method: 'stockPositions', args: [symbols] });
      if (overrides.stockPositions) return overrides.stockPositions(symbols);
      return {
        channels: [
          {
            accountChannel: 'lb',
            positions: [
              {
                symbol: '700.HK',
                symbolName: '腾讯控股',
                quantity: makeDecimal('200'),
                availableQuantity: makeDecimal('200'),
                currency: 'HKD',
                costPrice: makeDecimal('320.50'),
                market: 'HK',
                initQuantity: makeDecimal('200'),
              },
            ],
          },
        ],
      };
    },
    async fundPositions(symbols) {
      captured.calls.push({ method: 'fundPositions', args: [symbols] });
      if (overrides.fundPositions) return overrides.fundPositions(symbols);
      return {
        channels: [
          {
            accountChannel: 'lb',
            positions: [
              {
                symbol: 'HK0000676327.HK',
                symbolName: '高腾微财货币基金',
                currency: 'USD',
                holdingUnits: makeDecimal('1000.25'),
                costNetAssetValue: makeDecimal('10.1200'),
                currentNetAssetValue: makeDecimal('10.3500'),
                netAssetValueDay: new Date('2026-12-07T00:00:00.000Z'),
              },
            ],
          },
        ],
      };
    },
    async todayOrders(opts) {
      captured.calls.push({ method: 'todayOrders', args: [opts] });
      if (overrides.todayOrders) return overrides.todayOrders(opts);
      return [
        {
          orderId: 'ORD-20261208-001',
          symbol: 'AAPL.US',
          stockName: 'Apple Inc.',
          side: 1,
          orderType: 1,
          status: 7,
          quantity: makeDecimal('10'),
          executedQuantity: makeDecimal('0'),
          price: makeDecimal('220.00'),
          executedPrice: null,
          triggerPrice: null,
          currency: 'USD',
          timeInForce: 1,
          expireDate: null,
          outsideRth: 1,
          submittedAt: new Date('2026-12-08T01:30:00.000Z'),
          updatedAt: new Date('2026-12-08T01:30:01.000Z'),
          msg: '',
          remark: 'test-order',
        },
      ];
    },
    async historyOrders(opts) {
      captured.calls.push({ method: 'historyOrders', args: [opts] });
      if (overrides.historyOrders) return overrides.historyOrders(opts);
      return [
        {
          orderId: 'ORD-20261201-009',
          symbol: '700.HK',
          stockName: '腾讯控股',
          side: 2,
          orderType: 1,
          status: 5,
          quantity: makeDecimal('100'),
          executedQuantity: makeDecimal('100'),
          price: makeDecimal('415.00'),
          executedPrice: makeDecimal('415.20'),
          triggerPrice: null,
          currency: 'HKD',
          timeInForce: 1,
          expireDate: null,
          outsideRth: null,
          submittedAt: new Date('2026-12-01T02:00:00.000Z'),
          updatedAt: new Date('2026-12-01T02:01:00.000Z'),
          msg: '',
          remark: '',
        },
      ];
    },
    async estimateMaxPurchaseQuantity(opts) {
      captured.calls.push({ method: 'estimateMaxPurchaseQuantity', args: [opts] });
      if (overrides.estimateMaxPurchaseQuantity) return overrides.estimateMaxPurchaseQuantity(opts);
      return {
        cashMaxQty: makeDecimal('120'),
        marginMaxQty: makeDecimal('300'),
      };
    },
    async submitOrder(opts) {
      captured.calls.push({ method: 'submitOrder', args: [opts] });
      if (overrides.submitOrder) return overrides.submitOrder(opts);
      return { orderId: 'ORD-LIVE-999' };
    },
    async replaceOrder(opts) {
      captured.calls.push({ method: 'replaceOrder', args: [opts] });
      if (overrides.replaceOrder) return overrides.replaceOrder(opts);
      return undefined;
    },
    async cancelOrder(orderId) {
      captured.calls.push({ method: 'cancelOrder', args: [orderId] });
      if (overrides.cancelOrder) return overrides.cancelOrder(orderId);
      return undefined;
    },
  };

  const quoteApi = {
    async quote(symbols) {
      captured.calls.push({ method: 'quote', args: [symbols] });
      if (overrides.quote) return overrides.quote(symbols);
      return [
        {
          symbol: 'AAPL.US',
          lastDone: makeDecimal('225.50'),
          prevClose: makeDecimal('220.00'),
          open: makeDecimal('221.00'),
          high: makeDecimal('226.80'),
          low: makeDecimal('220.50'),
          volume: 45200000,
          turnover: makeDecimal('10123456789.00'),
          timestamp: new Date('2026-12-08T01:00:00.000Z'),
          tradeStatus: 0,
          preMarketQuote: null,
          postMarketQuote: null,
          overnightQuote: null,
        },
      ];
    },
    async optionQuote(symbols) {
      captured.calls.push({ method: 'optionQuote', args: [symbols] });
      if (overrides.optionQuote) return overrides.optionQuote(symbols);
      return [
        {
          symbol: 'TSLA270917C310000.US',
          underlyingSymbol: 'TSLA.US',
          direction: 2,
          contractType: 1,
          strikePrice: makeDecimal('310.00'),
          expiryDate: { year: 2027, month: 9, day: 17 },
          contractMultiplier: makeDecimal('100'),
          contractSize: makeDecimal('100'),
          lastDone: makeDecimal('120.50'),
          prevClose: makeDecimal('115.00'),
          open: makeDecimal('116.00'),
          high: makeDecimal('122.00'),
          low: makeDecimal('114.50'),
          volume: 350,
          turnover: makeDecimal('4217500.00'),
          impliedVolatility: makeDecimal('0.6425'),
          historicalVolatility: makeDecimal('0.5810'),
          openInterest: 4820,
          timestamp: new Date('2026-12-08T01:00:00.000Z'),
          tradeStatus: 0,
        },
      ];
    },
    async candlesticks(symbol, period, count, adjustType, tradeSessions) {
      captured.calls.push({
        method: 'candlesticks',
        args: [symbol, period, count, adjustType, tradeSessions],
      });
      return [
        {
          timestamp: new Date('2026-12-07T00:00:00.000Z'),
          open: makeDecimal('219.00'),
          high: makeDecimal('222.00'),
          low: makeDecimal('218.50'),
          close: makeDecimal('220.00'),
          volume: 38000000,
          turnover: makeDecimal('8360000000'),
          tradeSession: 0,
        },
      ];
    },
    async depth(symbol) {
      captured.calls.push({ method: 'depth', args: [symbol] });
      return {
        asks: [{ position: 1, price: makeDecimal('410.20'), volume: 1200, orderNum: 5 }],
        bids: [{ position: 1, price: makeDecimal('410.00'), volume: 1800, orderNum: 7 }],
      };
    },
    async watchlist() {
      captured.calls.push({ method: 'watchlist', args: [] });
      return [{ id: 1001, name: '核心观察', securities: [{ symbol: 'AAPL.US', market: 'US', name: 'Apple Inc.' }] }];
    },
    async staticInfo(symbols) {
      captured.calls.push({ method: 'staticInfo', args: [symbols] });
      return [{ symbol: '700.HK', nameCn: '腾讯控股', lotSize: 100 }];
    },
  };

  const sdk = {
    Decimal: MockDecimal,
    NaiveDate: MockNaiveDate,
    Period: { Min_1: 1, Min_5: 4, Min_60: 10, Day: 14, Week: 15, Month: 16 },
    AdjustType: { NoAdjust: 0, ForwardAdjust: 1 },
    TradeSessions: { Intraday: 0, All: 1 },
    QuoteTransport: { WebSocket: 0, Http: 1 },
    Language: { ZH_CN: 0, ZH_HK: 1, EN: 2 },
    OrderType: { LO: 1, ELO: 2, MO: 3, AO: 4, ALO: 5, ODD: 6, LIT: 7, MIT: 8 },
    OrderSide: { Buy: 1, Sell: 2 },
    OrderStatus: { Filled: 5, New: 7, PartialFilled: 11, Rejected: 14, Canceled: 15 },
    TimeInForceType: { Day: 1, GoodTilCanceled: 2, GoodTilDate: 3 },
    OutsideRTH: { RTHOnly: 1, AnyTime: 2, Overnight: 3, OptionPreMarket: 4 },
    Market: { US: 1, HK: 2, CN: 3, SG: 4, Crypto: 5 },
    Config: {
      fromApikey(appKey, appSecret, accessToken, extra) {
        captured.fromApikeyArgs = { appKey, appSecret, accessToken, extra };
        return { __mockConfig: true };
      },
    },
    TradeContext: { new: () => tradeApi },
    QuoteContext: { new: () => quoteApi },
  };

  return { sdk, captured };
}

test('read-only account, positions, quote, option_quote, candlesticks, depth, watchlist, static_info work with READ_SECRETS', async () => {
  const { sdk, captured } = createMockSdk();
  const svc = createLongbridgeService({ loadSdk: () => sdk });

  const bal = await svc.handle('longbridge/account_balance', { currency: 'hkd' }, READ_SECRETS);
  assert.equal(bal.balances[0].totalCash, '125000.50');
  assert.equal(captured.fromApikeyArgs.accessToken, READ_SECRETS.access_token);

  const pos = await svc.handle('longbridge/stock_positions', {}, READ_SECRETS);
  assert.equal(pos.positions[0].symbol, '700.HK');

  const funds = await svc.handle('longbridge/fund_positions', {}, READ_SECRETS);
  assert.equal(funds.positions[0].holdingUnits, '1000.25');

  const quote = await svc.handle('longbridge/quote', { symbols: ['aapl.us'] }, READ_SECRETS);
  assert.equal(quote.quotes[0].changeRate, 2.5);

  const opt = await svc.handle('longbridge/option_quote', { symbols: ['tsla270917c310000.us'] }, READ_SECRETS);
  assert.equal(opt.quotes[0].direction, 'Call');
  assert.equal(opt.quotes[0].expiryDate, '2027-09-17');

  const candles = await svc.handle('longbridge/candlesticks', { symbol: 'AAPL.US', period: '5m', count: 10 }, READ_SECRETS);
  assert.equal(candles.candlesticks[0].close, '220.00');

  const depth = await svc.handle('longbridge/depth', { symbol: '700.HK' }, READ_SECRETS);
  assert.equal(depth.bids[0].price, '410.00');

  const wl = await svc.handle('longbridge/watchlist', {}, READ_SECRETS);
  assert.equal(wl.totalGroups, 1);

  const info = await svc.handle('longbridge/static_info', { symbols: ['700.HK'] }, READ_SECRETS);
  assert.equal(info.securities[0].lotSize, 100);
});

test('read-only order queries and max purchase estimation work with READ_SECRETS', async () => {
  const { sdk, captured } = createMockSdk();
  const svc = createLongbridgeService({ loadSdk: () => sdk });

  const today = await svc.handle(
    'longbridge/today_orders',
    { symbol: 'aapl.us', status: ['New'], side: 'Buy' },
    READ_SECRETS,
  );
  assert.equal(today.readOnly, true);
  assert.equal(today.count, 1);
  assert.equal(today.orders[0].orderId, 'ORD-20261208-001');
  assert.equal(today.orders[0].side, 'Buy');
  assert.equal(today.orders[0].status, 'New');

  const hist = await svc.handle(
    'longbridge/history_orders',
    { symbol: '700.hk', status: ['Filled'], start_at: '2026-12-01', end_at: '2026-12-08' },
    READ_SECRETS,
  );
  assert.equal(hist.count, 1);
  assert.equal(hist.orders[0].status, 'Filled');
  assert.equal(hist.orders[0].executedPrice, '415.20');

  const est = await svc.handle(
    'longbridge/estimate_max_purchase_quantity',
    { symbol: 'aapl.us', order_type: 'LO', side: 'Buy', price: '220.50', currency: 'usd' },
    READ_SECRETS,
  );
  assert.equal(est.readOnly, true);
  assert.equal(est.cashMaxQty, '120');
  assert.equal(est.marginMaxQty, '300');
  assert.equal(captured.calls[2].args[0].fractionalShares, false);
});

test('blocks all write methods with TRADING_DISABLED when tradingEnabled is false or omitted', async () => {
  const { sdk, captured } = createMockSdk();
  const svc = createLongbridgeService({ loadSdk: () => sdk });

  for (const method of WRITE_METHODS) {
    await assert.rejects(
      () => svc.handle(method, { _options: { tradingEnabled: false } }, WRITE_SECRETS),
      (err) => err instanceof PluginError && err.errorCode === 'TRADING_DISABLED',
    );
    await assert.rejects(
      () => svc.handle(method, {}, WRITE_SECRETS),
      (err) => err instanceof PluginError && err.errorCode === 'TRADING_DISABLED',
    );
  }
  assert.equal(captured.calls.length, 0);
});

test('blocks write methods with TRADE_CREDENTIALS_MISSING and NEVER falls back to read-only access_token', async () => {
  const { sdk, captured } = createMockSdk();
  const svc = createLongbridgeService({ loadSdk: () => sdk });

  for (const method of WRITE_METHODS) {
    await assert.rejects(
      () => svc.handle(method, { _options: { tradingEnabled: true } }, READ_SECRETS),
      (err) =>
        err instanceof PluginError &&
        err.errorCode === 'TRADE_CREDENTIALS_MISSING' &&
        err.details?.missingKeys?.includes('trade_access_token'),
    );
  }
  assert.equal(captured.calls.length, 0);
});

test('submit_order supports dry_run rehearsal and live submission with isolated trade_access_token', async () => {
  const { sdk, captured } = createMockSdk();
  const svc = createLongbridgeService({ loadSdk: () => sdk });

  const dry = await svc.handle(
    'longbridge/submit_order',
    {
      symbol: 'aapl.us',
      order_type: 'LO',
      side: 'Buy',
      submitted_quantity: '10',
      submitted_price: '215.00',
      time_in_force: 'GoodTilDate',
      expire_date: '2026-12-31',
      outside_rth: 'AnyTime',
      remark: 'dry-run-check',
      dry_run: true,
      _options: { tradingEnabled: true, enablePapertrading: true },
    },
    WRITE_SECRETS,
  );
  assert.equal(dry.dryRun, true);
  assert.equal(dry.submitted, false);
  assert.equal(dry.validatedOrder.symbol, 'AAPL.US');
  assert.equal(dry.validatedOrder.expireDate, '2026-12-31');
  assert.equal(dry.validatedOrder.paperTrading, true);
  assert.equal(captured.calls.length, 0);

  const live = await svc.handle(
    'longbridge/submit_order',
    {
      symbol: 'aapl.us',
      order_type: 'LO',
      side: 'Buy',
      submitted_quantity: '10',
      submitted_price: '215.00',
      time_in_force: 'Day',
      _options: { tradingEnabled: true },
    },
    WRITE_SECRETS,
  );
  assert.equal(live.dryRun, false);
  assert.equal(live.submitted, true);
  assert.equal(live.orderId, 'ORD-LIVE-999');
  assert.equal(captured.fromApikeyArgs.accessToken, WRITE_SECRETS.trade_access_token);
  assert.equal(captured.calls[0].method, 'submitOrder');
});

test('replace_order and cancel_order execute only when tradingEnabled and trade_access_token are set', async () => {
  const { sdk, captured } = createMockSdk();
  const svc = createLongbridgeService({ loadSdk: () => sdk });

  const rep = await svc.handle(
    'longbridge/replace_order',
    {
      order_id: 'ORD-20261208-001',
      quantity: '20',
      price: '218.50',
      remark: 'adjust price',
      _options: { tradingEnabled: true },
    },
    WRITE_SECRETS,
  );
  assert.equal(rep.replaced, true);
  assert.equal(rep.orderId, 'ORD-20261208-001');
  assert.equal(rep.quantity, '20');
  assert.equal(captured.calls[0].method, 'replaceOrder');

  const can = await svc.handle(
    'longbridge/cancel_order',
    {
      order_id: 'ORD-20261208-001',
      _options: { tradingEnabled: true },
    },
    WRITE_SECRETS,
  );
  assert.equal(can.canceled, true);
  assert.equal(can.orderId, 'ORD-20261208-001');
  assert.equal(captured.calls[1].method, 'cancelOrder');
});

test('rejects invalid order params and redacts trade_access_token in upstream errors', async () => {
  const { sdk } = createMockSdk({
    submitOrder() {
      throw new Error(`401 Unauthorized: bad token ${WRITE_SECRETS.trade_access_token}`);
    },
  });
  const svc = createLongbridgeService({ loadSdk: () => sdk });

  await assert.rejects(
    () =>
      svc.handle(
        'longbridge/submit_order',
        {
          symbol: 'AAPL.US',
          order_type: 'LO',
          side: 'Buy',
          submitted_quantity: '10',
          time_in_force: 'GoodTilDate',
          _options: { tradingEnabled: true },
        },
        WRITE_SECRETS,
      ),
    (err) => err instanceof PluginError && err.errorCode === 'INVALID_PARAMS',
  );

  await assert.rejects(
    () =>
      svc.handle(
        'longbridge/submit_order',
        {
          symbol: 'AAPL.US',
          order_type: 'LO',
          side: 'Buy',
          submitted_quantity: '10',
          submitted_price: '200',
          _options: { tradingEnabled: true },
        },
        WRITE_SECRETS,
      ),
    (err) =>
      err instanceof PluginError &&
      err.errorCode === 'AUTH_FAILED' &&
      !err.message.includes(WRITE_SECRETS.trade_access_token) &&
      err.message.includes('[REDACTED]'),
  );

  assert.ok(READ_METHODS.length === 13);
  assert.ok(WRITE_METHODS.length === 3);
});
