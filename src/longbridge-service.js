'use strict';

const READ_METHODS = Object.freeze([
  'longbridge/account_balance',
  'longbridge/stock_positions',
  'longbridge/fund_positions',
  'longbridge/quote',
  'longbridge/option_quote',
  'longbridge/candlesticks',
  'longbridge/depth',
  'longbridge/watchlist',
  'longbridge/static_info',
  'longbridge/today_orders',
  'longbridge/history_orders',
  'longbridge/estimate_max_purchase_quantity',
  'longbridge/health_check',
]);

const WRITE_METHODS = Object.freeze([
  'longbridge/submit_order',
  'longbridge/replace_order',
  'longbridge/cancel_order',
]);

const ALLOWED_METHODS = Object.freeze([...READ_METHODS, ...WRITE_METHODS]);
const READ_METHOD_SET = new Set(READ_METHODS);
const WRITE_METHOD_SET = new Set(WRITE_METHODS);
const ALLOWED_METHOD_SET = new Set(ALLOWED_METHODS);

const REGION_ENDPOINTS = Object.freeze({
  global: {
    httpUrl: 'https://openapi.longbridge.com',
    quoteWsUrl: 'wss://openapi-quote.longbridge.com/v2',
    tradeWsUrl: 'wss://openapi-trade.longbridge.com/v2',
  },
  cn: {
    httpUrl: 'https://openapi.longbridge.cn',
    quoteWsUrl: 'wss://openapi-quote.longbridge.cn/v2',
    tradeWsUrl: 'wss://openapi-trade.longbridge.cn/v2',
  },
});

const PERIOD_MAP = Object.freeze({
  '1m': 'Min_1',
  min_1: 'Min_1',
  '2m': 'Min_2',
  min_2: 'Min_2',
  '3m': 'Min_3',
  min_3: 'Min_3',
  '5m': 'Min_5',
  min_5: 'Min_5',
  '10m': 'Min_10',
  min_10: 'Min_10',
  '15m': 'Min_15',
  min_15: 'Min_15',
  '20m': 'Min_20',
  min_20: 'Min_20',
  '30m': 'Min_30',
  min_30: 'Min_30',
  '45m': 'Min_45',
  min_45: 'Min_45',
  '60m': 'Min_60',
  '1h': 'Min_60',
  min_60: 'Min_60',
  '120m': 'Min_120',
  '2h': 'Min_120',
  min_120: 'Min_120',
  '180m': 'Min_180',
  '3h': 'Min_180',
  min_180: 'Min_180',
  '240m': 'Min_240',
  '4h': 'Min_240',
  min_240: 'Min_240',
  day: 'Day',
  '1d': 'Day',
  week: 'Week',
  '1w': 'Week',
  month: 'Month',
  '1mo': 'Month',
  quarter: 'Quarter',
  year: 'Year',
});

const ADJUST_TYPE_MAP = Object.freeze({
  no_adjust: 'NoAdjust',
  forward_adjust: 'ForwardAdjust',
});

const TRADE_SESSIONS_MAP = Object.freeze({
  intraday: 'Intraday',
  all: 'All',
});

const ORDER_TYPE_MAP = Object.freeze({
  lo: 'LO',
  elo: 'ELO',
  mo: 'MO',
  ao: 'AO',
  alo: 'ALO',
  odd: 'ODD',
  lit: 'LIT',
  mit: 'MIT',
  tslpamt: 'TSLPAMT',
  tslppct: 'TSLPPCT',
  tsmamt: 'TSMAMT',
  tsmpct: 'TSMPCT',
  slo: 'SLO',
});

const ORDER_SIDE_MAP = Object.freeze({
  buy: 'Buy',
  sell: 'Sell',
});

const TIME_IN_FORCE_MAP = Object.freeze({
  day: 'Day',
  gtc: 'GoodTilCanceled',
  good_til_canceled: 'GoodTilCanceled',
  goodtilcanceled: 'GoodTilCanceled',
  gtd: 'GoodTilDate',
  good_til_date: 'GoodTilDate',
  goodtildate: 'GoodTilDate',
});

const OUTSIDE_RTH_MAP = Object.freeze({
  rth_only: 'RTHOnly',
  rthonly: 'RTHOnly',
  any_time: 'AnyTime',
  anytime: 'AnyTime',
  overnight: 'Overnight',
  option_pre_market: 'OptionPreMarket',
  optionpremarket: 'OptionPreMarket',
});

const ORDER_STATUS_MAP = Object.freeze({
  not_reported: 'NotReported',
  notreported: 'NotReported',
  replaced_not_reported: 'ReplacedNotReported',
  replacednotreported: 'ReplacedNotReported',
  protected_not_reported: 'ProtectedNotReported',
  protectednotreported: 'ProtectedNotReported',
  varieties_not_reported: 'VarietiesNotReported',
  varietiesnotreported: 'VarietiesNotReported',
  filled: 'Filled',
  wait_to_new: 'WaitToNew',
  waittonew: 'WaitToNew',
  new: 'New',
  wait_to_replace: 'WaitToReplace',
  waittoreplace: 'WaitToReplace',
  pending_replace: 'PendingReplace',
  pendingreplace: 'PendingReplace',
  replaced: 'Replaced',
  partial_filled: 'PartialFilled',
  partialfilled: 'PartialFilled',
  wait_to_cancel: 'WaitToCancel',
  waittocancel: 'WaitToCancel',
  pending_cancel: 'PendingCancel',
  pendingcancel: 'PendingCancel',
  rejected: 'Rejected',
  canceled: 'Canceled',
  cancelled: 'Canceled',
  expired: 'Expired',
  partial_withdrawal: 'PartialWithdrawal',
  partialwithdrawal: 'PartialWithdrawal',
  delayed_not_reported: 'DelayedNotReported',
  delayednotreported: 'DelayedNotReported',
});

const MARKET_MAP = Object.freeze({
  us: 'US',
  hk: 'HK',
  cn: 'CN',
  sg: 'SG',
  crypto: 'Crypto',
});

const OPTION_TYPE_LABELS = Object.freeze({
  0: 'Unknown',
  1: 'American',
  2: 'Europe',
});

const OPTION_DIRECTION_LABELS = Object.freeze({
  0: 'Unknown',
  1: 'Put',
  2: 'Call',
});

const ORDER_SIDE_LABELS = Object.freeze({
  0: 'Unknown',
  1: 'Buy',
  2: 'Sell',
});

const ORDER_TYPE_LABELS = Object.freeze({
  0: 'Unknown',
  1: 'LO',
  2: 'ELO',
  3: 'MO',
  4: 'AO',
  5: 'ALO',
  6: 'ODD',
  7: 'LIT',
  8: 'MIT',
  9: 'TSLPAMT',
  10: 'TSLPPCT',
  11: 'TSMAMT',
  12: 'TSMPCT',
  13: 'SLO',
});

const ORDER_STATUS_LABELS = Object.freeze({
  0: 'Unknown',
  1: 'NotReported',
  2: 'ReplacedNotReported',
  3: 'ProtectedNotReported',
  4: 'VarietiesNotReported',
  5: 'Filled',
  6: 'WaitToNew',
  7: 'New',
  8: 'WaitToReplace',
  9: 'PendingReplace',
  10: 'Replaced',
  11: 'PartialFilled',
  12: 'WaitToCancel',
  13: 'PendingCancel',
  14: 'Rejected',
  15: 'Canceled',
  16: 'Expired',
  17: 'PartialWithdrawal',
  18: 'DelayedNotReported',
});

const TIME_IN_FORCE_LABELS = Object.freeze({
  0: 'Unknown',
  1: 'Day',
  2: 'GoodTilCanceled',
  3: 'GoodTilDate',
});

const OUTSIDE_RTH_LABELS = Object.freeze({
  0: 'Unknown',
  1: 'RTHOnly',
  2: 'AnyTime',
  3: 'Overnight',
  4: 'OptionPreMarket',
});

const SYMBOL_PATTERN = /^[A-Za-z0-9._-]+\.[A-Za-z]{2,6}$/;
const CURRENCY_PATTERN = /^[A-Z]{3}$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

class PluginError extends Error {
  constructor(errorCode, message, details = undefined) {
    super(message);
    this.name = 'PluginError';
    this.errorCode = errorCode;
    this.details = details;
  }
}

function toPlainNumberOrString(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string') return value;
  if (typeof value === 'bigint') return Number(value);
  if (value instanceof Date) return value.toISOString();
  if (typeof value.toString === 'function') {
    const str = value.toString();
    return str === '[object Object]' ? null : str;
  }
  return null;
}

function toTimestampIso(value) {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    const ms = value < 1e12 ? value * 1000 : value;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? value : d.toISOString();
  }
  return null;
}

function toNaiveDateString(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed || null;
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString().slice(0, 10);
  }
  if (
    typeof value === 'object' &&
    typeof value.year === 'number' &&
    typeof value.month === 'number' &&
    typeof value.day === 'number'
  ) {
    const y = String(value.year).padStart(4, '0');
    const m = String(value.month).padStart(2, '0');
    const d = String(value.day).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof value.toString === 'function') {
    const str = value.toString();
    return str === '[object Object]' ? null : str;
  }
  return null;
}

function mapEnumLabel(value, labels) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return labels[value] ?? String(value);
  return String(value);
}

function toSdkDecimal(sdk, raw, fieldName, { required = false, positive = true } = {}) {
  if (raw === undefined || raw === null || raw === '') {
    if (required) {
      throw new PluginError('INVALID_PARAMS', `缺少必填参数 ${fieldName}。`);
    }
    return undefined;
  }
  const str = typeof raw === 'number' ? String(raw) : typeof raw === 'string' ? raw.trim() : '';
  const num = Number(str);
  if (!str || !Number.isFinite(num) || (positive && num <= 0)) {
    throw new PluginError(
      'INVALID_PARAMS',
      `参数 ${fieldName} ("${raw}") 必须是有效的${positive ? '正数' : '数值'}。`,
    );
  }
  if (typeof sdk.Decimal === 'function') {
    return new sdk.Decimal(str);
  }
  return str;
}

function parseNaiveDate(sdk, raw, fieldName) {
  if (raw === undefined || raw === null || raw === '') return undefined;
  if (typeof raw !== 'string' || !DATE_PATTERN.test(raw.trim())) {
    throw new PluginError(
      'INVALID_PARAMS',
      `参数 ${fieldName} 必须是 YYYY-MM-DD 格式的日期（例如 2026-12-31）。`,
    );
  }
  const [, y, m, d] = DATE_PATTERN.exec(raw.trim());
  const year = Number(y);
  const month = Number(m);
  const day = Number(d);
  if (typeof sdk.NaiveDate === 'function') {
    return new sdk.NaiveDate(year, month, day);
  }
  return { year, month, day };
}

function parseDateInput(raw, fieldName) {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const d =
    raw instanceof Date
      ? raw
      : typeof raw === 'number'
        ? new Date(raw < 1e12 ? raw * 1000 : raw)
        : new Date(String(raw));
  if (Number.isNaN(d.getTime())) {
    throw new PluginError(
      'INVALID_PARAMS',
      `参数 ${fieldName} ("${raw}") 不是有效的时间格式，请使用 ISO-8601（例如 2026-12-01T00:00:00Z）或 YYYY-MM-DD。`,
    );
  }
  return d;
}

function resolveEnumValue(sdk, enumObjName, map, raw, fieldName, { required = false, defaultKey } = {}) {
  let keySource = raw;
  if (keySource === undefined || keySource === null || keySource === '') {
    if (defaultKey !== undefined) {
      keySource = defaultKey;
    } else if (required) {
      throw new PluginError('INVALID_PARAMS', `缺少必填参数 ${fieldName}。`);
    } else {
      return undefined;
    }
  }
  const normalized = String(keySource).trim().toLowerCase();
  const enumMember = map[normalized];
  const enumObj = sdk[enumObjName];
  if (!enumMember || !enumObj || enumObj[enumMember] === undefined) {
    throw new PluginError(
      'INVALID_PARAMS',
      `参数 ${fieldName} 值 "${raw}" 无效，允许值：${Object.values(map).filter((v, i, a) => a.indexOf(v) === i).join(' / ')}。`,
    );
  }
  return { value: enumObj[enumMember], label: enumMember };
}

function computeChange(lastDoneStr, prevCloseStr) {
  const last = Number(lastDoneStr);
  const prev = Number(prevCloseStr);
  if (!Number.isFinite(last) || !Number.isFinite(prev) || prev === 0) {
    return { change: null, changeRate: null };
  }
  const change = Number((last - prev).toFixed(6));
  const changeRate = Number((((last - prev) / prev) * 100).toFixed(4));
  return { change, changeRate };
}

function normalizeSymbol(raw, fieldName = 'symbol') {
  if (typeof raw !== 'string') {
    throw new PluginError(
      'INVALID_PARAMS',
      `参数 ${fieldName} 必须是字符串，例如 AAPL.US、700.HK 或 600519.SH。`,
    );
  }
  const trimmed = raw.trim().toUpperCase();
  if (!trimmed || !SYMBOL_PATTERN.test(trimmed)) {
    throw new PluginError(
      'INVALID_PARAMS',
      `标的代码 "${raw}" 格式无效，请使用 "代码.市场" 格式（例如 AAPL.US、700.HK、600519.SH）。`,
    );
  }
  return trimmed;
}

function normalizeSymbols(rawSymbols, { required = false, max = 500, fieldName = 'symbols' } = {}) {
  if (rawSymbols === undefined || rawSymbols === null) {
    if (required) {
      throw new PluginError(
        'INVALID_PARAMS',
        `缺少必填参数 ${fieldName}，请提供标的代码数组（例如 ["AAPL.US", "700.HK"]）。`,
      );
    }
    return undefined;
  }
  if (!Array.isArray(rawSymbols)) {
    throw new PluginError(
      'INVALID_PARAMS',
      `参数 ${fieldName} 必须是字符串数组（例如 ["AAPL.US", "700.HK"]）。`,
    );
  }
  if (required && rawSymbols.length === 0) {
    throw new PluginError(
      'INVALID_PARAMS',
      `参数 ${fieldName} 不能为空数组，请至少提供一个标的代码。`,
    );
  }
  if (rawSymbols.length > max) {
    throw new PluginError(
      'INVALID_PARAMS',
      `参数 ${fieldName} 最多支持 ${max} 个标的，当前传入 ${rawSymbols.length} 个。`,
    );
  }
  const deduped = [];
  const seen = new Set();
  for (const item of rawSymbols) {
    const sym = normalizeSymbol(item, fieldName);
    if (!seen.has(sym)) {
      seen.add(sym);
      deduped.push(sym);
    }
  }
  return deduped;
}

function normalizeCurrency(rawCurrency) {
  if (rawCurrency === undefined || rawCurrency === null || rawCurrency === '') {
    return undefined;
  }
  if (typeof rawCurrency !== 'string') {
    throw new PluginError('INVALID_PARAMS', '参数 currency 必须是 3 位币种代码，例如 HKD、USD 或 CNH。');
  }
  const upper = rawCurrency.trim().toUpperCase();
  if (!CURRENCY_PATTERN.test(upper)) {
    throw new PluginError(
      'INVALID_PARAMS',
      `币种 "${rawCurrency}" 格式无效，请使用 3 位大写币种代码（例如 HKD、USD、CNH）。`,
    );
  }
  return upper;
}

function resolveReadCredentials(secrets) {
  const safe = secrets && typeof secrets === 'object' ? secrets : {};
  const appKey = typeof safe.app_key === 'string' ? safe.app_key.trim() : '';
  const appSecret = typeof safe.app_secret === 'string' ? safe.app_secret.trim() : '';
  const accessToken = typeof safe.access_token === 'string' ? safe.access_token.trim() : '';

  const missingKeys = [];
  if (!appKey) missingKeys.push('app_key');
  if (!appSecret) missingKeys.push('app_secret');
  if (!accessToken) missingKeys.push('access_token');

  if (missingKeys.length > 0) {
    throw new PluginError(
      'CREDENTIALS_MISSING',
      `缺少长桥只读 OpenAPI 凭证：${missingKeys.join(', ')}。请在 Cindy 插件详情页填写 App Key、App Secret 与只读 Access Token 后重试。`,
      { missingKeys },
    );
  }

  return { appKey, appSecret, accessToken };
}

/**
 * Strictly resolves credentials for trading write operations.
 * NEVER falls back to read-only `access_token` — requires explicit `trade_access_token`.
 */
function resolveWriteCredentials(secrets) {
  const safe = secrets && typeof secrets === 'object' ? secrets : {};
  const appKey = typeof safe.app_key === 'string' ? safe.app_key.trim() : '';
  const appSecret = typeof safe.app_secret === 'string' ? safe.app_secret.trim() : '';
  const tradeAccessToken =
    typeof safe.trade_access_token === 'string' ? safe.trade_access_token.trim() : '';

  const missingKeys = [];
  if (!appKey) missingKeys.push('app_key');
  if (!appSecret) missingKeys.push('app_secret');
  if (!tradeAccessToken) missingKeys.push('trade_access_token');

  if (missingKeys.length > 0) {
    throw new PluginError(
      'TRADE_CREDENTIALS_MISSING',
      `缺少独立的交易写凭证：${missingKeys.join(', ')}。为保障资金安全，交易写操作不会复用只读 Access Token，请在 Cindy 插件设置页的「交易写权限」区域单独填写 Trade Access Token。`,
      { missingKeys },
    );
  }

  return { appKey, appSecret, accessToken: tradeAccessToken };
}

function buildSdkConfig(sdk, credentials, options = {}) {
  const region = options.region === 'cn' ? 'cn' : 'global';
  const endpoints = REGION_ENDPOINTS[region];
  const transportMode = options.quoteTransport === 'ws' ? 'ws' : 'http';

  const extra = {
    httpUrl: endpoints.httpUrl,
    quoteWsUrl: endpoints.quoteWsUrl,
    tradeWsUrl: endpoints.tradeWsUrl,
    enablePrintQuotePackages: false,
    enableOvernight: Boolean(options.enableOvernight),
    enablePapertrading: Boolean(options.enablePapertrading),
  };

  if (sdk.QuoteTransport) {
    extra.quoteTransport =
      transportMode === 'ws' ? sdk.QuoteTransport.WebSocket : sdk.QuoteTransport.Http;
  }
  if (sdk.Language) {
    extra.language = sdk.Language.ZH_CN;
  }

  return sdk.Config.fromApikey(
    credentials.appKey,
    credentials.appSecret,
    credentials.accessToken,
    extra,
  );
}

function serializeAccountBalance(item) {
  const cashInfos = Array.isArray(item.cashInfos)
    ? item.cashInfos.map((c) => ({
        currency: c.currency ?? null,
        withdrawCash: toPlainNumberOrString(c.withdrawCash),
        availableCash: toPlainNumberOrString(c.availableCash),
        frozenCash: toPlainNumberOrString(c.frozenCash),
        settlingCash: toPlainNumberOrString(c.settlingCash),
      }))
    : [];

  const frozenTransactionFees = Array.isArray(item.frozenTransactionFees)
    ? item.frozenTransactionFees.map((f) => ({
        currency: f.currency ?? null,
        frozenTransactionFee: toPlainNumberOrString(f.frozenTransactionFee),
      }))
    : [];

  return {
    currency: item.currency ?? null,
    totalCash: toPlainNumberOrString(item.totalCash),
    netAssets: toPlainNumberOrString(item.netAssets),
    buyPower: toPlainNumberOrString(item.buyPower),
    maxFinanceAmount: toPlainNumberOrString(item.maxFinanceAmount),
    remainingFinanceAmount: toPlainNumberOrString(item.remainingFinanceAmount),
    riskLevel: typeof item.riskLevel === 'number' ? item.riskLevel : null,
    marginCall: toPlainNumberOrString(item.marginCall),
    initMargin: toPlainNumberOrString(item.initMargin),
    maintenanceMargin: toPlainNumberOrString(item.maintenanceMargin),
    cashInfos,
    frozenTransactionFees,
  };
}

function serializeStockPositions(resp) {
  const channels = Array.isArray(resp?.channels) ? resp.channels : [];
  const flatPositions = [];
  const normalizedChannels = channels.map((ch) => {
    const positions = Array.isArray(ch.positions)
      ? ch.positions.map((p) => {
          const item = {
            accountChannel: ch.accountChannel ?? null,
            symbol: p.symbol ?? null,
            symbolName: p.symbolName ?? null,
            quantity: toPlainNumberOrString(p.quantity),
            availableQuantity: toPlainNumberOrString(p.availableQuantity),
            currency: p.currency ?? null,
            costPrice: toPlainNumberOrString(p.costPrice),
            market: p.market ?? null,
            initQuantity: toPlainNumberOrString(p.initQuantity),
          };
          flatPositions.push(item);
          return item;
        })
      : [];
    return {
      accountChannel: ch.accountChannel ?? null,
      positions,
    };
  });

  return {
    totalPositions: flatPositions.length,
    channels: normalizedChannels,
    positions: flatPositions,
  };
}

function serializeFundPositions(resp) {
  const channels = Array.isArray(resp?.channels) ? resp.channels : [];
  const flatPositions = [];
  const normalizedChannels = channels.map((ch) => {
    const positions = Array.isArray(ch.positions)
      ? ch.positions.map((p) => {
          const item = {
            accountChannel: ch.accountChannel ?? null,
            symbol: p.symbol ?? null,
            symbolName: p.symbolName ?? null,
            currency: p.currency ?? null,
            holdingUnits: toPlainNumberOrString(p.holdingUnits),
            costNetAssetValue: toPlainNumberOrString(p.costNetAssetValue),
            currentNetAssetValue: toPlainNumberOrString(p.currentNetAssetValue),
            netAssetValueDay: toTimestampIso(p.netAssetValueDay),
          };
          flatPositions.push(item);
          return item;
        })
      : [];
    return {
      accountChannel: ch.accountChannel ?? null,
      positions,
    };
  });

  return {
    totalPositions: flatPositions.length,
    channels: normalizedChannels,
    positions: flatPositions,
  };
}

function serializePrePostQuote(q) {
  if (!q) return null;
  const lastDone = toPlainNumberOrString(q.lastDone);
  const prevClose = toPlainNumberOrString(q.prevClose);
  const { change, changeRate } = computeChange(lastDone, prevClose);
  return {
    lastDone,
    prevClose,
    high: toPlainNumberOrString(q.high),
    low: toPlainNumberOrString(q.low),
    volume: typeof q.volume === 'number' ? q.volume : toPlainNumberOrString(q.volume),
    turnover: toPlainNumberOrString(q.turnover),
    timestamp: toTimestampIso(q.timestamp),
    change,
    changeRate,
  };
}

function serializeQuote(q) {
  const lastDone = toPlainNumberOrString(q.lastDone);
  const prevClose = toPlainNumberOrString(q.prevClose);
  const { change, changeRate } = computeChange(lastDone, prevClose);
  return {
    symbol: q.symbol ?? null,
    lastDone,
    prevClose,
    open: toPlainNumberOrString(q.open),
    high: toPlainNumberOrString(q.high),
    low: toPlainNumberOrString(q.low),
    volume: typeof q.volume === 'number' ? q.volume : toPlainNumberOrString(q.volume),
    turnover: toPlainNumberOrString(q.turnover),
    timestamp: toTimestampIso(q.timestamp),
    tradeStatus: q.tradeStatus ?? null,
    change,
    changeRate,
    preMarketQuote: serializePrePostQuote(q.preMarketQuote),
    postMarketQuote: serializePrePostQuote(q.postMarketQuote),
    overnightQuote: serializePrePostQuote(q.overnightQuote),
  };
}

function serializeOptionQuote(q) {
  const lastDone = toPlainNumberOrString(q.lastDone);
  const prevClose = toPlainNumberOrString(q.prevClose);
  const { change, changeRate } = computeChange(lastDone, prevClose);

  return {
    symbol: q.symbol ?? null,
    underlyingSymbol: q.underlyingSymbol ?? null,
    direction: mapEnumLabel(q.direction, OPTION_DIRECTION_LABELS),
    contractType: mapEnumLabel(q.contractType, OPTION_TYPE_LABELS),
    strikePrice: toPlainNumberOrString(q.strikePrice),
    expiryDate: toNaiveDateString(q.expiryDate),
    contractMultiplier: toPlainNumberOrString(q.contractMultiplier),
    contractSize: toPlainNumberOrString(q.contractSize),
    lastDone,
    prevClose,
    open: toPlainNumberOrString(q.open),
    high: toPlainNumberOrString(q.high),
    low: toPlainNumberOrString(q.low),
    volume: typeof q.volume === 'number' ? q.volume : toPlainNumberOrString(q.volume),
    turnover: toPlainNumberOrString(q.turnover),
    change,
    changeRate,
    impliedVolatility: toPlainNumberOrString(q.impliedVolatility),
    historicalVolatility: toPlainNumberOrString(q.historicalVolatility),
    openInterest:
      typeof q.openInterest === 'number' ? q.openInterest : toPlainNumberOrString(q.openInterest),
    timestamp: toTimestampIso(q.timestamp),
    tradeStatus: q.tradeStatus ?? null,
  };
}

function serializeOrder(o) {
  return {
    orderId: o.orderId ?? null,
    symbol: o.symbol ?? null,
    stockName: o.stockName ?? null,
    side: mapEnumLabel(o.side, ORDER_SIDE_LABELS),
    orderType: mapEnumLabel(o.orderType, ORDER_TYPE_LABELS),
    status: mapEnumLabel(o.status, ORDER_STATUS_LABELS),
    quantity: toPlainNumberOrString(o.quantity),
    executedQuantity: toPlainNumberOrString(o.executedQuantity),
    price: toPlainNumberOrString(o.price),
    executedPrice: toPlainNumberOrString(o.executedPrice),
    triggerPrice: toPlainNumberOrString(o.triggerPrice),
    currency: o.currency ?? null,
    timeInForce: mapEnumLabel(o.timeInForce, TIME_IN_FORCE_LABELS),
    expireDate: toNaiveDateString(o.expireDate),
    outsideRth: mapEnumLabel(o.outsideRth, OUTSIDE_RTH_LABELS),
    submittedAt: toTimestampIso(o.submittedAt),
    updatedAt: toTimestampIso(o.updatedAt),
    msg: o.msg ?? null,
    remark: o.remark ?? null,
  };
}

function serializeCandlestick(c) {
  return {
    timestamp: toTimestampIso(c.timestamp),
    open: toPlainNumberOrString(c.open),
    high: toPlainNumberOrString(c.high),
    low: toPlainNumberOrString(c.low),
    close: toPlainNumberOrString(c.close),
    volume: typeof c.volume === 'number' ? c.volume : toPlainNumberOrString(c.volume),
    turnover: toPlainNumberOrString(c.turnover),
    tradeSession: c.tradeSession ?? null,
  };
}

function serializeDepthLevel(d) {
  return {
    position: typeof d.position === 'number' ? d.position : null,
    price: toPlainNumberOrString(d.price),
    volume: typeof d.volume === 'number' ? d.volume : toPlainNumberOrString(d.volume),
    orderNum: typeof d.orderNum === 'number' ? d.orderNum : null,
  };
}

function serializeDepth(symbol, depth) {
  return {
    symbol,
    asks: Array.isArray(depth?.asks) ? depth.asks.map(serializeDepthLevel) : [],
    bids: Array.isArray(depth?.bids) ? depth.bids.map(serializeDepthLevel) : [],
  };
}

function serializeWatchlist(groups) {
  const list = Array.isArray(groups)
    ? groups.map((g) => ({
        id: g.id ?? null,
        name: g.name ?? null,
        securities: Array.isArray(g.securities)
          ? g.securities.map((s) => ({
              symbol: s.symbol ?? null,
              market: s.market ?? null,
              name: s.name ?? null,
              watchedPrice: toPlainNumberOrString(s.watchedPrice),
              watchedAt: toTimestampIso(s.watchedAt),
            }))
          : [],
      }))
    : [];
  return {
    totalGroups: list.length,
    groups: list,
  };
}

function serializeStaticInfo(info) {
  return {
    symbol: info.symbol ?? null,
    nameCn: info.nameCn ?? null,
    nameEn: info.nameEn ?? null,
    nameHk: info.nameHk ?? null,
    exchange: info.exchange ?? null,
    currency: info.currency ?? null,
    lotSize: typeof info.lotSize === 'number' ? info.lotSize : null,
    totalShares: typeof info.totalShares === 'number' ? info.totalShares : toPlainNumberOrString(info.totalShares),
    circulatingShares:
      typeof info.circulatingShares === 'number'
        ? info.circulatingShares
        : toPlainNumberOrString(info.circulatingShares),
    hkShares: typeof info.hkShares === 'number' ? info.hkShares : toPlainNumberOrString(info.hkShares),
    eps: toPlainNumberOrString(info.eps),
    epsTtm: toPlainNumberOrString(info.epsTtm),
    bps: toPlainNumberOrString(info.bps),
    dividendPerShare: toPlainNumberOrString(info.dividendYield),
    board: info.board ?? null,
  };
}

function redactErrorMessage(rawMessage, credentials, rawSecrets) {
  let msg = String(rawMessage || 'Longbridge API request failed');
  const secretsToRedact = [];
  if (credentials) {
    secretsToRedact.push(credentials.appKey, credentials.appSecret, credentials.accessToken);
  }
  if (rawSecrets && typeof rawSecrets === 'object') {
    secretsToRedact.push(
      rawSecrets.app_key,
      rawSecrets.app_secret,
      rawSecrets.access_token,
      rawSecrets.trade_access_token,
    );
  }
  for (const secret of secretsToRedact) {
    if (typeof secret === 'string' && secret.length >= 4) {
      msg = msg.split(secret).join('[REDACTED]');
    }
  }
  return msg;
}

function classifyUpstreamError(err, credentials, rawSecrets) {
  if (err instanceof PluginError) return err;
  const raw = redactErrorMessage(err?.message || err, credentials, rawSecrets);
  const lower = raw.toLowerCase();

  if (
    lower.includes('401') ||
    lower.includes('unauthorized') ||
    lower.includes('invalid token') ||
    lower.includes('token expired') ||
    lower.includes('signature') ||
    lower.includes('authentication') ||
    lower.includes('auth')
  ) {
    return new PluginError(
      'AUTH_FAILED',
      `长桥 OpenAPI 认证失败：${raw}。请检查 Cindy 插件设置中的凭证是否正确且未过期。`,
    );
  }

  if (
    lower.includes('403') ||
    lower.includes('permission') ||
    lower.includes('quote package') ||
    lower.includes('no quote') ||
    lower.includes('forbidden')
  ) {
    return new PluginError(
      'PERMISSION_DENIED',
      `长桥 OpenAPI 权限不足或未开通对应权限/行情包：${raw}。请确认账号已开通对应市场行情或交易权限。`,
    );
  }

  if (lower.includes('429') || lower.includes('rate limit') || lower.includes('too many requests')) {
    return new PluginError(
      'RATE_LIMITED',
      `长桥 OpenAPI 请求频率超限：${raw}。请稍后再试。`,
    );
  }

  return new PluginError('UPSTREAM_ERROR', `长桥 OpenAPI 调用失败：${raw}`);
}

function createLongbridgeService({ loadSdk }) {
  if (typeof loadSdk !== 'function') {
    throw new Error('loadSdk function is required');
  }

  async function handle(method, params, secrets) {
    if (!ALLOWED_METHOD_SET.has(method)) {
      throw new PluginError(
        'UNSUPPORTED_METHOD',
        `方法 "${method}" 不受支持。`,
      );
    }

    const args = params && typeof params === 'object' ? params : {};
    const options = args._options && typeof args._options === 'object' ? args._options : {};
    const isWriteMethod = WRITE_METHOD_SET.has(method);

    // Double-layer isolation gate for write methods:
    // 1. Explicit master trading switch must be enabled (default false)
    // 2. Separate trade_access_token must be provided (never falls back to read-only access_token)
    if (isWriteMethod && options.tradingEnabled !== true) {
      throw new PluginError(
        'TRADING_DISABLED',
        '交易写操作当前处于关闭状态。如需使用下单、改单或撤单功能，请先前往 Cindy 插件设置页显式开启「启用交易写操作」并配置独立的 Trade Access Token（建议先用模拟盘验证）。',
      );
    }

    const credentials = isWriteMethod
      ? resolveWriteCredentials(secrets)
      : resolveReadCredentials(secrets);

    let sdk;
    try {
      sdk = loadSdk();
    } catch (err) {
      throw new PluginError(
        'SDK_LOAD_FAILED',
        `无法加载 Longbridge SDK：${err?.message || err}。当前插件包可能缺少本平台对应的原生模块。`,
      );
    }

    try {
      const config = buildSdkConfig(sdk, credentials, options);

      switch (method) {
        case 'longbridge/account_balance': {
          const currency = normalizeCurrency(args.currency);
          const tradeCtx = sdk.TradeContext.new(config);
          const balances = await tradeCtx.accountBalance(currency);
          const items = Array.isArray(balances) ? balances.map(serializeAccountBalance) : [];
          return {
            readOnly: true,
            currencyFilter: currency ?? null,
            count: items.length,
            balances: items,
          };
        }

        case 'longbridge/stock_positions': {
          const symbols = normalizeSymbols(args.symbols, { required: false, max: 500 });
          const tradeCtx = sdk.TradeContext.new(config);
          const resp = await tradeCtx.stockPositions(symbols);
          return {
            readOnly: true,
            symbolFilter: symbols ?? null,
            ...serializeStockPositions(resp),
          };
        }

        case 'longbridge/fund_positions': {
          const symbols = normalizeSymbols(args.symbols, { required: false, max: 500 });
          const tradeCtx = sdk.TradeContext.new(config);
          const resp = await tradeCtx.fundPositions(symbols);
          return {
            readOnly: true,
            symbolFilter: symbols ?? null,
            ...serializeFundPositions(resp),
          };
        }

        case 'longbridge/quote': {
          const symbols = normalizeSymbols(args.symbols, { required: true, max: 500 });
          const quoteCtx = sdk.QuoteContext.new(config);
          const quotes = await quoteCtx.quote(symbols);
          const items = Array.isArray(quotes) ? quotes.map(serializeQuote) : [];
          return {
            readOnly: true,
            count: items.length,
            quotes: items,
          };
        }

        case 'longbridge/option_quote': {
          const symbols = normalizeSymbols(args.symbols, { required: true, max: 500 });
          const quoteCtx = sdk.QuoteContext.new(config);
          const quotes = await quoteCtx.optionQuote(symbols);
          const items = Array.isArray(quotes) ? quotes.map(serializeOptionQuote) : [];
          return {
            readOnly: true,
            count: items.length,
            quotes: items,
          };
        }

        case 'longbridge/candlesticks': {
          const symbol = normalizeSymbol(args.symbol, 'symbol');
          const periodKey = String(args.period || 'day').trim().toLowerCase();
          const periodEnumName = PERIOD_MAP[periodKey];
          if (!periodEnumName || sdk.Period?.[periodEnumName] === undefined) {
            throw new PluginError(
              'INVALID_PARAMS',
              `不支持的 K 线周期 "${args.period}"。支持：1m/5m/15m/30m/60m/day/week/month/quarter/year 等。`,
            );
          }

          const adjustKey = String(args.adjust_type || 'no_adjust').trim().toLowerCase();
          const adjustEnumName = ADJUST_TYPE_MAP[adjustKey];
          if (!adjustEnumName || sdk.AdjustType?.[adjustEnumName] === undefined) {
            throw new PluginError(
              'INVALID_PARAMS',
              `不支持的复权方式 "${args.adjust_type}"，仅支持 "no_adjust"（不复权）或 "forward_adjust"（前复权）。`,
            );
          }

          const sessionKey = String(args.trade_sessions || 'intraday').trim().toLowerCase();
          const sessionEnumName = TRADE_SESSIONS_MAP[sessionKey];
          if (!sessionEnumName || sdk.TradeSessions?.[sessionEnumName] === undefined) {
            throw new PluginError(
              'INVALID_PARAMS',
              `不支持的交易时段 "${args.trade_sessions}"，仅支持 "intraday"（盘中）或 "all"（全部时段）。`,
            );
          }

          const rawCount = args.count === undefined || args.count === null ? 30 : Number(args.count);
          if (!Number.isInteger(rawCount) || rawCount < 1 || rawCount > 1000) {
            throw new PluginError('INVALID_PARAMS', '参数 count 必须是 1 到 1000 之间的整数。');
          }

          const quoteCtx = sdk.QuoteContext.new(config);
          const candles = await quoteCtx.candlesticks(
            symbol,
            sdk.Period[periodEnumName],
            rawCount,
            sdk.AdjustType[adjustEnumName],
            sdk.TradeSessions[sessionEnumName],
          );
          const items = Array.isArray(candles) ? candles.map(serializeCandlestick) : [];
          return {
            readOnly: true,
            symbol,
            period: periodKey,
            adjustType: adjustKey,
            tradeSessions: sessionKey,
            count: items.length,
            candlesticks: items,
          };
        }

        case 'longbridge/depth': {
          const symbol = normalizeSymbol(args.symbol, 'symbol');
          const quoteCtx = sdk.QuoteContext.new(config);
          const depth = await quoteCtx.depth(symbol);
          return {
            readOnly: true,
            ...serializeDepth(symbol, depth),
          };
        }

        case 'longbridge/watchlist': {
          const quoteCtx = sdk.QuoteContext.new(config);
          const groups = await quoteCtx.watchlist();
          return {
            readOnly: true,
            ...serializeWatchlist(groups),
          };
        }

        case 'longbridge/static_info': {
          const symbols = normalizeSymbols(args.symbols, { required: true, max: 500 });
          const quoteCtx = sdk.QuoteContext.new(config);
          const infos = await quoteCtx.staticInfo(symbols);
          const items = Array.isArray(infos) ? infos.map(serializeStaticInfo) : [];
          return {
            readOnly: true,
            count: items.length,
            securities: items,
          };
        }

        case 'longbridge/today_orders': {
          const opts = {};
          if (args.symbol !== undefined && args.symbol !== null && args.symbol !== '') {
            opts.symbol = normalizeSymbol(args.symbol, 'symbol');
          }
          if (args.status !== undefined && args.status !== null) {
            if (!Array.isArray(args.status)) {
              throw new PluginError('INVALID_PARAMS', '参数 status 必须是订单状态字符串数组。');
            }
            opts.status = args.status.map((s) =>
              resolveEnumValue(sdk, 'OrderStatus', ORDER_STATUS_MAP, s, 'status', { required: true }).value,
            );
          }
          if (args.side !== undefined && args.side !== null && args.side !== '') {
            opts.side = resolveEnumValue(sdk, 'OrderSide', ORDER_SIDE_MAP, args.side, 'side').value;
          }
          if (args.market !== undefined && args.market !== null && args.market !== '') {
            opts.market = resolveEnumValue(sdk, 'Market', MARKET_MAP, args.market, 'market').value;
          }
          if (args.order_id !== undefined && args.order_id !== null && String(args.order_id).trim() !== '') {
            opts.orderId = String(args.order_id).trim();
          }

          const tradeCtx = sdk.TradeContext.new(config);
          const orders = await tradeCtx.todayOrders(Object.keys(opts).length > 0 ? opts : undefined);
          const items = Array.isArray(orders) ? orders.map(serializeOrder) : [];
          return {
            readOnly: true,
            count: items.length,
            orders: items,
          };
        }

        case 'longbridge/history_orders': {
          const opts = {};
          if (args.symbol !== undefined && args.symbol !== null && args.symbol !== '') {
            opts.symbol = normalizeSymbol(args.symbol, 'symbol');
          }
          if (args.status !== undefined && args.status !== null) {
            if (!Array.isArray(args.status)) {
              throw new PluginError('INVALID_PARAMS', '参数 status 必须是订单状态字符串数组。');
            }
            opts.status = args.status.map((s) =>
              resolveEnumValue(sdk, 'OrderStatus', ORDER_STATUS_MAP, s, 'status', { required: true }).value,
            );
          }
          if (args.side !== undefined && args.side !== null && args.side !== '') {
            opts.side = resolveEnumValue(sdk, 'OrderSide', ORDER_SIDE_MAP, args.side, 'side').value;
          }
          if (args.market !== undefined && args.market !== null && args.market !== '') {
            opts.market = resolveEnumValue(sdk, 'Market', MARKET_MAP, args.market, 'market').value;
          }
          if (args.start_at !== undefined && args.start_at !== null && args.start_at !== '') {
            opts.startAt = parseDateInput(args.start_at, 'start_at');
          }
          if (args.end_at !== undefined && args.end_at !== null && args.end_at !== '') {
            opts.endAt = parseDateInput(args.end_at, 'end_at');
          }

          const tradeCtx = sdk.TradeContext.new(config);
          const orders = await tradeCtx.historyOrders(Object.keys(opts).length > 0 ? opts : undefined);
          const items = Array.isArray(orders) ? orders.map(serializeOrder) : [];
          return {
            readOnly: true,
            count: items.length,
            orders: items,
          };
        }

        case 'longbridge/estimate_max_purchase_quantity': {
          const symbol = normalizeSymbol(args.symbol, 'symbol');
          const orderType = resolveEnumValue(sdk, 'OrderType', ORDER_TYPE_MAP, args.order_type, 'order_type', {
            required: true,
          });
          const side = resolveEnumValue(sdk, 'OrderSide', ORDER_SIDE_MAP, args.side, 'side', {
            required: true,
          });
          const price = toSdkDecimal(sdk, args.price, 'price', { required: false, positive: true });
          const currency = normalizeCurrency(args.currency);
          const fractionalShares = Boolean(args.fractional_shares);

          const opts = {
            symbol,
            orderType: orderType.value,
            side: side.value,
            fractionalShares,
          };
          if (price !== undefined) opts.price = price;
          if (currency !== undefined) opts.currency = currency;
          if (args.order_id !== undefined && args.order_id !== null && String(args.order_id).trim() !== '') {
            opts.orderId = String(args.order_id).trim();
          }

          const tradeCtx = sdk.TradeContext.new(config);
          const est = await tradeCtx.estimateMaxPurchaseQuantity(opts);
          return {
            readOnly: true,
            symbol,
            orderType: orderType.label,
            side: side.label,
            price: price !== undefined ? toPlainNumberOrString(price) : null,
            currency: currency ?? null,
            fractionalShares,
            cashMaxQty: toPlainNumberOrString(est?.cashMaxQty),
            marginMaxQty: toPlainNumberOrString(est?.marginMaxQty),
          };
        }

        case 'longbridge/submit_order': {
          const symbol = normalizeSymbol(args.symbol, 'symbol');
          const orderType = resolveEnumValue(sdk, 'OrderType', ORDER_TYPE_MAP, args.order_type, 'order_type', {
            required: true,
          });
          const side = resolveEnumValue(sdk, 'OrderSide', ORDER_SIDE_MAP, args.side, 'side', {
            required: true,
          });
          const submittedQuantity = toSdkDecimal(sdk, args.submitted_quantity, 'submitted_quantity', {
            required: true,
            positive: true,
          });
          const timeInForce = resolveEnumValue(
            sdk,
            'TimeInForceType',
            TIME_IN_FORCE_MAP,
            args.time_in_force,
            'time_in_force',
            { required: true, defaultKey: 'day' },
          );
          const submittedPrice = toSdkDecimal(sdk, args.submitted_price, 'submitted_price', {
            required: false,
            positive: true,
          });
          const triggerPrice = toSdkDecimal(sdk, args.trigger_price, 'trigger_price', {
            required: false,
            positive: true,
          });
          const expireDate = parseNaiveDate(sdk, args.expire_date, 'expire_date');
          const outsideRth = resolveEnumValue(sdk, 'OutsideRTH', OUTSIDE_RTH_MAP, args.outside_rth, 'outside_rth');

          if (timeInForce.label === 'GoodTilDate' && !expireDate) {
            throw new PluginError(
              'INVALID_PARAMS',
              '当 time_in_force 为 GoodTilDate 时，必须提供 expire_date（YYYY-MM-DD）。',
            );
          }

          if (args.remark !== undefined && args.remark !== null && String(args.remark).length > 64) {
            throw new PluginError('INVALID_PARAMS', '参数 remark 长度不能超过 64 个字符。');
          }

          const opts = {
            symbol,
            orderType: orderType.value,
            side: side.value,
            submittedQuantity,
            timeInForce: timeInForce.value,
          };
          if (submittedPrice !== undefined) opts.submittedPrice = submittedPrice;
          if (triggerPrice !== undefined) opts.triggerPrice = triggerPrice;
          if (expireDate !== undefined) opts.expireDate = expireDate;
          if (outsideRth !== undefined) opts.outsideRth = outsideRth.value;
          if (args.remark !== undefined && args.remark !== null && String(args.remark).trim() !== '') {
            opts.remark = String(args.remark).trim();
          }

          const preview = {
            symbol,
            orderType: orderType.label,
            side: side.label,
            submittedQuantity: toPlainNumberOrString(submittedQuantity),
            submittedPrice: submittedPrice !== undefined ? toPlainNumberOrString(submittedPrice) : null,
            triggerPrice: triggerPrice !== undefined ? toPlainNumberOrString(triggerPrice) : null,
            timeInForce: timeInForce.label,
            expireDate: expireDate !== undefined ? toNaiveDateString(expireDate) : null,
            outsideRth: outsideRth !== undefined ? outsideRth.label : null,
            remark: opts.remark ?? null,
            paperTrading: Boolean(options.enablePapertrading),
          };

          if (args.dry_run === true) {
            return {
              dryRun: true,
              submitted: false,
              validatedOrder: preview,
              note: '本次为 dry_run 演练模式，参数与交易权限校验通过，未向长桥发送真实下单请求。',
            };
          }

          const tradeCtx = sdk.TradeContext.new(config);
          const resp = await tradeCtx.submitOrder(opts);
          return {
            dryRun: false,
            submitted: true,
            orderId: resp?.orderId ?? null,
            order: preview,
          };
        }

        case 'longbridge/replace_order': {
          const orderId = typeof args.order_id === 'string' ? args.order_id.trim() : '';
          if (!orderId) {
            throw new PluginError('INVALID_PARAMS', '缺少必填参数 order_id。');
          }
          const quantity = toSdkDecimal(sdk, args.quantity, 'quantity', {
            required: true,
            positive: true,
          });
          const price = toSdkDecimal(sdk, args.price, 'price', {
            required: false,
            positive: true,
          });
          const triggerPrice = toSdkDecimal(sdk, args.trigger_price, 'trigger_price', {
            required: false,
            positive: true,
          });
          if (args.remark !== undefined && args.remark !== null && String(args.remark).length > 64) {
            throw new PluginError('INVALID_PARAMS', '参数 remark 长度不能超过 64 个字符。');
          }

          const opts = { orderId, quantity };
          if (price !== undefined) opts.price = price;
          if (triggerPrice !== undefined) opts.triggerPrice = triggerPrice;
          if (args.remark !== undefined && args.remark !== null && String(args.remark).trim() !== '') {
            opts.remark = String(args.remark).trim();
          }

          const tradeCtx = sdk.TradeContext.new(config);
          await tradeCtx.replaceOrder(opts);
          return {
            replaced: true,
            orderId,
            quantity: toPlainNumberOrString(quantity),
            price: price !== undefined ? toPlainNumberOrString(price) : null,
            triggerPrice: triggerPrice !== undefined ? toPlainNumberOrString(triggerPrice) : null,
            remark: opts.remark ?? null,
          };
        }

        case 'longbridge/cancel_order': {
          const orderId = typeof args.order_id === 'string' ? args.order_id.trim() : '';
          if (!orderId) {
            throw new PluginError('INVALID_PARAMS', '缺少必填参数 order_id。');
          }

          const tradeCtx = sdk.TradeContext.new(config);
          await tradeCtx.cancelOrder(orderId);
          return {
            canceled: true,
            orderId,
          };
        }

        case 'longbridge/health_check': {
          const tradeCtx = sdk.TradeContext.new(config);
          const balances = await tradeCtx.accountBalance();
          const currencies = Array.isArray(balances)
            ? balances.map((b) => b.currency).filter(Boolean)
            : [];
          return {
            ok: true,
            readOnly: true,
            region: options.region === 'cn' ? 'cn' : 'global',
            currencies,
            checkedAt: new Date().toISOString(),
          };
        }

        default:
          throw new PluginError('UNSUPPORTED_METHOD', `方法 "${method}" 不受支持。`);
      }
    } catch (err) {
      throw classifyUpstreamError(err, credentials, secrets);
    }
  }

  return { handle };
}

module.exports = {
  READ_METHODS,
  WRITE_METHODS,
  ALLOWED_METHODS,
  PERIOD_MAP,
  ADJUST_TYPE_MAP,
  TRADE_SESSIONS_MAP,
  ORDER_TYPE_MAP,
  ORDER_SIDE_MAP,
  TIME_IN_FORCE_MAP,
  OUTSIDE_RTH_MAP,
  ORDER_STATUS_MAP,
  PluginError,
  createLongbridgeService,
  normalizeSymbol,
  normalizeSymbols,
  normalizeCurrency,
  resolveReadCredentials,
  resolveWriteCredentials,
  serializeAccountBalance,
  serializeStockPositions,
  serializeFundPositions,
  serializeQuote,
  serializeOptionQuote,
  serializeOrder,
  serializeCandlestick,
  serializeDepth,
  serializeWatchlist,
  serializeStaticInfo,
  redactErrorMessage,
};
