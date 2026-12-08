'use strict';

const TOOL_TO_METHOD = Object.freeze({
  // Read-only tools
  account_balance: 'longbridge/account_balance',
  stock_positions: 'longbridge/stock_positions',
  fund_positions: 'longbridge/fund_positions',
  quote: 'longbridge/quote',
  option_quote: 'longbridge/option_quote',
  candlesticks: 'longbridge/candlesticks',
  depth: 'longbridge/depth',
  watchlist: 'longbridge/watchlist',
  static_info: 'longbridge/static_info',
  today_orders: 'longbridge/today_orders',
  history_orders: 'longbridge/history_orders',
  estimate_max_purchase_quantity: 'longbridge/estimate_max_purchase_quantity',
  // Permission-isolated trading write tools
  submit_order: 'longbridge/submit_order',
  replace_order: 'longbridge/replace_order',
  cancel_order: 'longbridge/cancel_order',
});

const WRITE_TOOLS = new Set(['submit_order', 'replace_order', 'cancel_order']);

const RESERVED_ERROR_CODES = new Set([
  'GHOST_NOT_FOUND',
  'GHOST_NAMESPACE_MISMATCH',
  'GHOST_ASLEEP',
  'GHOST_CRASHED',
  'TIMEOUT',
  'INTERNAL',
]);

const DEFAULT_PREFS = Object.freeze({
  region: 'global',
  quoteTransport: 'http',
  enableOvernight: false,
  enablePapertrading: false,
  tradingEnabled: false,
});

let cachedPrefs = null;
const channel = new BroadcastChannel('longbridge');

async function loadPrefs(forceReload) {
  if (cachedPrefs && !forceReload) return cachedPrefs;
  try {
    const resp = await fetch('/kv');
    if (resp.ok) {
      const data = await resp.json();
      cachedPrefs = {
        region: data && data.region === 'cn' ? 'cn' : 'global',
        quoteTransport: data && data.quoteTransport === 'ws' ? 'ws' : 'http',
        enableOvernight: Boolean(data && data.enableOvernight),
        enablePapertrading: Boolean(data && data.enablePapertrading),
        tradingEnabled: Boolean(data && data.tradingEnabled === true),
      };
      return cachedPrefs;
    }
  } catch {
    // Fall back to defaults if /kv is unavailable
  }
  cachedPrefs = { ...DEFAULT_PREFS };
  return cachedPrefs;
}

function normalizeErrorCode(rawCode) {
  if (typeof rawCode === 'string' && rawCode && !RESERVED_ERROR_CODES.has(rawCode)) {
    return rawCode;
  }
  return 'LONGBRIDGE_CALL_FAILED';
}

function extractNodeError(response, isWriteTool) {
  const rpcError = response && response.error && typeof response.error === 'object' ? response.error : null;
  const rawCode =
    (rpcError && rpcError.data && rpcError.data.errorCode) ||
    (response && response.errorCode) ||
    'LONGBRIDGE_CALL_FAILED';
  const errorCode = normalizeErrorCode(rawCode);
  let message =
    (rpcError && rpcError.message) ||
    (response && response.message) ||
    '长桥 OpenAPI 调用失败，请检查凭证配置和网络连接后重试。';

  if (rawCode === 'PERMISSION_DENIED' || /missing secret|secret.*not/i.test(String(message))) {
    if (isWriteTool) {
      return {
        errorCode: 'TRADE_CREDENTIALS_MISSING',
        message:
          '尚未配置独立的交易写凭证（Trade Access Token）。为保障资金安全，交易写操作不会复用只读 Access Token，请前往插件设置页的「交易写权限」区域单独配置。',
      };
    }
    return {
      errorCode: 'CREDENTIALS_MISSING',
      message:
        '尚未配置完整的长桥只读 OpenAPI 凭证（App Key、App Secret、Access Token）。请前往 Cindy 插件详情页填写凭证后重试。',
    };
  }

  return { errorCode, message: String(message) };
}

channel.onmessage = async function (event) {
  const data = event && event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'settings-changed') {
    await loadPrefs(true);
    return;
  }

  if (data.type === 'health-check') {
    const requestId = data.requestId || '';
    try {
      const prefs = await loadPrefs(true);
      const response = await cindy.node.request({
        method: 'longbridge/health_check',
        params: { _options: prefs },
        timeoutMs: 20000,
      });
      if (!response || !response.ok) {
        const err = extractNodeError(response, false);
        channel.postMessage({
          type: 'health-check-result',
          requestId,
          ok: false,
          errorCode: err.errorCode,
          message: err.message,
        });
        return;
      }
      channel.postMessage({
        type: 'health-check-result',
        requestId,
        ok: true,
        result: response.result,
      });
    } catch (err) {
      channel.postMessage({
        type: 'health-check-result',
        requestId,
        ok: false,
        errorCode: 'LONGBRIDGE_CALL_FAILED',
        message: err && err.message ? err.message : '连接检测失败，请稍后重试。',
      });
    }
  }
};

cindy.onHostMessage(async function (msg) {
  if (!msg || msg.type !== 'tool-call') return;

  const method = TOOL_TO_METHOD[msg.tool];
  if (!method) {
    await cindy.send({
      type: 'tool-result',
      callId: msg.callId,
      ok: false,
      errorCode: 'UNSUPPORTED_TOOL',
      message: `未知或不支持的工具 "${msg.tool}"。`,
    });
    return;
  }

  const isWriteTool = WRITE_TOOLS.has(msg.tool);

  try {
    // Always reload prefs for write tools so toggling tradingEnabled takes effect immediately
    const prefs = await loadPrefs(isWriteTool);
    if (isWriteTool && prefs.tradingEnabled !== true) {
      await cindy.send({
        type: 'tool-result',
        callId: msg.callId,
        ok: false,
        errorCode: 'TRADING_DISABLED',
        message:
          '交易写操作当前处于关闭状态。如需使用下单、改单或撤单功能，请先前往 Cindy 插件设置页显式开启「启用交易写操作」并配置独立的 Trade Access Token（建议先用模拟盘验证）。',
      });
      return;
    }

    const args = msg.args && typeof msg.args === 'object' ? msg.args : {};
    const response = await cindy.node.request({
      method,
      callId: msg.callId,
      cancelWithCall: true,
      params: { ...args, _options: prefs },
      timeoutMs: 30000,
    });

    if (!response || !response.ok) {
      const err = extractNodeError(response, isWriteTool);
      await cindy.send({
        type: 'tool-result',
        callId: msg.callId,
        ok: false,
        errorCode: err.errorCode,
        message: err.message,
      });
      return;
    }

    await cindy.send({
      type: 'tool-result',
      callId: msg.callId,
      ok: true,
      result: response.result,
    });
  } catch (err) {
    await cindy.send({
      type: 'tool-result',
      callId: msg.callId,
      ok: false,
      errorCode: 'LONGBRIDGE_CALL_FAILED',
      message: err && err.message ? err.message : '长桥 OpenAPI 调用异常，请稍后重试。',
    });
  }
});
