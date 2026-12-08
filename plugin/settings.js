'use strict';

(function () {
  const SECRET_KEYS = ['app_key', 'app_secret', 'access_token', 'trade_access_token'];
  const channel = new BroadcastChannel('longbridge');
  let pendingHealthCheckId = null;

  function $(id) {
    return document.getElementById(id);
  }

  function setStatus(elId, text, kind) {
    const el = $(elId);
    if (!el) return;
    el.textContent = text || '';
    el.className = 'status' + (kind ? ' ' + kind : '');
  }

  async function refreshSecrets() {
    try {
      const resp = await fetch('/secrets');
      if (!resp.ok) return;
      const list = await resp.json();
      const map = new Map();
      if (Array.isArray(list)) {
        for (const item of list) {
          if (item && item.key) map.set(item.key, item);
        }
      }
      for (const key of SECRET_KEYS) {
        const badge = $('status-' + key);
        const info = map.get(key);
        if (!badge) continue;
        if (info && info.saved) {
          badge.textContent = info.tail ? '已保存 (…' + info.tail + ')' : '已保存';
          badge.className = 'badge saved';
        } else {
          badge.textContent = '未配置';
          badge.className = 'badge';
        }
      }
    } catch {
      // Ignore transient fetch errors
    }
  }

  async function saveSecret(key) {
    const input = $('secret-' + key);
    const val = input ? input.value.trim() : '';
    if (!val) {
      setStatus('secret-msg', '请先输入 ' + key + ' 的值再保存。', 'err');
      return;
    }
    try {
      const resp = await fetch('/secrets/' + encodeURIComponent(key), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: val }),
      });
      if (!resp.ok) {
        setStatus('secret-msg', '保存 ' + key + ' 失败（HTTP ' + resp.status + '）。', 'err');
        return;
      }
      if (input) input.value = '';
      setStatus('secret-msg', key + ' 已安全保存。', 'ok');
      await refreshSecrets();
    } catch (err) {
      setStatus('secret-msg', '保存失败：' + (err && err.message ? err.message : String(err)), 'err');
    }
  }

  async function clearSecret(key) {
    try {
      const resp = await fetch('/secrets/' + encodeURIComponent(key), {
        method: 'DELETE',
      });
      if (!resp.ok) {
        setStatus('secret-msg', '清除 ' + key + ' 失败（HTTP ' + resp.status + '）。', 'err');
        return;
      }
      const input = $('secret-' + key);
      if (input) input.value = '';
      setStatus('secret-msg', key + ' 已清除。', 'ok');
      await refreshSecrets();
    } catch (err) {
      setStatus('secret-msg', '清除失败：' + (err && err.message ? err.message : String(err)), 'err');
    }
  }

  async function loadPrefs() {
    try {
      const resp = await fetch('/kv');
      if (!resp.ok) return;
      const cfg = await resp.json();
      if ($('pref-region')) {
        $('pref-region').value = cfg && cfg.region === 'cn' ? 'cn' : 'global';
      }
      if ($('pref-quoteTransport')) {
        $('pref-quoteTransport').value = cfg && cfg.quoteTransport === 'ws' ? 'ws' : 'http';
      }
      if ($('pref-enableOvernight')) {
        $('pref-enableOvernight').checked = Boolean(cfg && cfg.enableOvernight);
      }
      if ($('pref-enablePapertrading')) {
        $('pref-enablePapertrading').checked = Boolean(cfg && cfg.enablePapertrading);
      }
      if ($('pref-tradingEnabled')) {
        $('pref-tradingEnabled').checked = Boolean(cfg && cfg.tradingEnabled === true);
      }
    } catch {
      // Keep default UI values
    }
  }

  async function savePrefs() {
    const payload = {
      region: $('pref-region') && $('pref-region').value === 'cn' ? 'cn' : 'global',
      quoteTransport: $('pref-quoteTransport') && $('pref-quoteTransport').value === 'ws' ? 'ws' : 'http',
      enableOvernight: Boolean($('pref-enableOvernight') && $('pref-enableOvernight').checked),
      enablePapertrading: Boolean($('pref-enablePapertrading') && $('pref-enablePapertrading').checked),
      tradingEnabled: Boolean($('pref-tradingEnabled') && $('pref-tradingEnabled').checked),
    };
    try {
      const resp = await fetch('/kv', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) {
        setStatus('pref-msg', '保存偏好失败（HTTP ' + resp.status + '）。', 'err');
        return;
      }
      channel.postMessage({ type: 'settings-changed' });
      const tradeState = payload.tradingEnabled ? '已开启交易写开关' : '交易写开关保持关闭';
      setStatus('pref-msg', '偏好已保存（' + tradeState + '）。', 'ok');
    } catch (err) {
      setStatus('pref-msg', '保存偏好失败：' + (err && err.message ? err.message : String(err)), 'err');
    }
  }

  function testConnection() {
    const btn = $('test-conn');
    if (btn) btn.disabled = true;
    pendingHealthCheckId = 'hc-' + Date.now();
    setStatus('pref-msg', '正在检测长桥只读连接…', '');
    channel.postMessage({ type: 'health-check', requestId: pendingHealthCheckId });

    const currentId = pendingHealthCheckId;
    setTimeout(function () {
      if (pendingHealthCheckId === currentId) {
        pendingHealthCheckId = null;
        if (btn) btn.disabled = false;
        setStatus('pref-msg', '连接检测超时，请确认插件已启用且网络通畅。', 'err');
      }
    }, 22000);
  }

  channel.onmessage = function (event) {
    const data = event && event.data;
    if (!data || data.type !== 'health-check-result') return;
    if (pendingHealthCheckId && data.requestId !== pendingHealthCheckId) return;
    pendingHealthCheckId = null;
    const btn = $('test-conn');
    if (btn) btn.disabled = false;
    if (data.ok) {
      const currencies =
        data.result && Array.isArray(data.result.currencies) && data.result.currencies.length > 0
          ? data.result.currencies.join(', ')
          : '已连接';
      setStatus('pref-msg', '只读连接成功（账户币种：' + currencies + '）。', 'ok');
    } else {
      setStatus('pref-msg', data.message || '连接失败，请检查凭证配置。', 'err');
    }
  };

  for (const key of SECRET_KEYS) {
    const saveBtn = $('save-' + key);
    const clearBtn = $('clear-' + key);
    if (saveBtn) saveBtn.addEventListener('click', function () { saveSecret(key); });
    if (clearBtn) clearBtn.addEventListener('click', function () { clearSecret(key); });
  }

  if ($('save-prefs')) $('save-prefs').addEventListener('click', savePrefs);
  if ($('test-conn')) $('test-conn').addEventListener('click', testConnection);

  refreshSecrets();
  loadPrefs();
})();
