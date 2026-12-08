'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { READ_METHODS, WRITE_METHODS } = require('../src/longbridge-service');

const ROOT = path.resolve(__dirname, '..');
const PLUGIN_DIR = path.join(ROOT, 'plugin');

test('ghost.json v1.2.1 enforces third-party naming, id=longbridge, icon, per-call write approval, and strict secretBindings isolation', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(PLUGIN_DIR, 'ghost.json'), 'utf8'));
  assert.equal(manifest.schemaVersion, 3);
  assert.equal(manifest.id, 'longbridge');
  assert.equal(manifest.name, '长桥 OpenAPI 第三方客户端');
  assert.equal(manifest.version, '1.2.1');
  assert.equal(manifest.command, 'longbridge');
  assert.equal(manifest.settingsHtml, 'settings.html');
  assert.equal(manifest.icon, 'assets/icon.png');
  const iconPath = path.join(PLUGIN_DIR, manifest.icon);
  assert.ok(fs.existsSync(iconPath), 'Icon file must exist');
  assert.ok(fs.statSync(iconPath).size <= 180 * 1024, 'Icon must be <= 180 KiB');
  assert.ok(manifest.releaseNotes && manifest.releaseNotes.length > 10);

  const enLocale = JSON.parse(fs.readFileSync(path.join(PLUGIN_DIR, 'locales/en.json'), 'utf8'));
  const zhLocale = JSON.parse(fs.readFileSync(path.join(PLUGIN_DIR, 'locales/zh-CN.json'), 'utf8'));
  assert.equal(enLocale.name, 'Unofficial Longbridge Client');
  assert.equal(zhLocale.name, '长桥 OpenAPI 第三方客户端');

  const toolNames = manifest.tools.map((t) => t.name).sort();
  assert.deepEqual(toolNames, [
    'account_balance',
    'cancel_order',
    'candlesticks',
    'depth',
    'estimate_max_purchase_quantity',
    'fund_positions',
    'history_orders',
    'option_quote',
    'quote',
    'replace_order',
    'static_info',
    'stock_positions',
    'submit_order',
    'today_orders',
    'watchlist',
  ]);

  // All 3 write tools must declare approval: "each-call"
  for (const writeToolName of ['submit_order', 'replace_order', 'cancel_order']) {
    const tool = manifest.tools.find((t) => t.name === writeToolName);
    assert.equal(tool.approval, 'each-call', `${writeToolName} must require each-call approval`);
  }

  // Verify secretBindings isolation
  const bindings = new Map(manifest.node.secretBindings.map((b) => [b.key, b]));
  assert.deepEqual([...bindings.keys()], ['app_key', 'app_secret', 'access_token', 'trade_access_token']);

  // Read-only access_token must NEVER be bound to write methods
  const readBindingMethods = bindings.get('access_token').methods;
  assert.deepEqual([...readBindingMethods].sort(), [...READ_METHODS].sort());
  for (const wm of WRITE_METHODS) {
    assert.equal(readBindingMethods.includes(wm), false, `access_token must not bind ${wm}`);
  }

  // trade_access_token must ONLY be bound to write methods
  const tradeBindingMethods = bindings.get('trade_access_token').methods;
  assert.deepEqual([...tradeBindingMethods].sort(), [...WRITE_METHODS].sort());
  for (const rm of READ_METHODS) {
    assert.equal(tradeBindingMethods.includes(rm), false, `trade_access_token must not bind ${rm}`);
  }

  // setup.requires must ONLY require read-only credentials (trade_access_token is optional)
  assert.deepEqual(manifest.setup.requires, [
    { anyOf: ['secret:app_key'] },
    { anyOf: ['secret:app_secret'] },
    { anyOf: ['secret:access_token'] },
  ]);

  // Verify locales align with manifest tools and secretBindings
  for (const localeFile of Object.values(manifest.locales)) {
    const loc = JSON.parse(fs.readFileSync(path.join(PLUGIN_DIR, localeFile), 'utf8'));
    for (const toolName of Object.keys(loc.tools || {})) {
      assert.ok(toolNames.includes(toolName), `Unknown tool in ${localeFile}: ${toolName}`);
    }
    for (const key of Object.keys(loc.node?.secretBindings || {})) {
      assert.ok(bindings.has(key), `Unknown secretBinding in ${localeFile}: ${key}`);
    }
  }
});

test('settings.js manages all 4 secrets via /secrets and tradingEnabled switch via /kv', () => {
  const settingsJs = fs.readFileSync(path.join(PLUGIN_DIR, 'settings.js'), 'utf8');
  assert.match(settingsJs, /trade_access_token/);
  assert.match(settingsJs, /tradingEnabled/);
  assert.match(settingsJs, /fetch\('\/secrets\/'/);
  assert.doesNotMatch(settingsJs, /trade_access_token.*\/kv|app_secret.*\/kv/);
});

test('built plugin/node/worker.cjs enforces TRADING_DISABLED, TRADE_CREDENTIALS_MISSING, and CREDENTIALS_MISSING over stdio', async () => {
  const workerPath = path.join(PLUGIN_DIR, 'node', 'worker.cjs');
  assert.ok(fs.existsSync(workerPath), 'Run npm run build before running tests');

  const child = spawn(process.execPath, [workerPath], {
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  const responses = [];
  let buffer = '';
  child.stdout.on('data', (chunk) => {
    buffer += chunk.toString('utf8');
    let idx;
    while ((idx = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (line) responses.push(JSON.parse(line));
    }
  });

  const sendAndWait = (payload) =>
    new Promise((resolve, reject) => {
      const targetCount = responses.length + 1;
      const timer = setTimeout(() => reject(new Error('Worker response timeout')), 5000);
      const check = () => {
        if (responses.length >= targetCount) {
          clearTimeout(timer);
          resolve(responses[targetCount - 1]);
        } else {
          setTimeout(check, 20);
        }
      };
      child.stdin.write((typeof payload === 'string' ? payload : JSON.stringify(payload)) + '\n');
      check();
    });

  try {
    // 1. Parse error
    const r1 = await sendAndWait('{not-json');
    assert.equal(r1.error.code, -32700);

    // 2. Write method blocked when tradingEnabled is not true
    const r2 = await sendAndWait({
      jsonrpc: '2.0',
      id: 2,
      method: 'longbridge/submit_order',
      params: { symbol: 'AAPL.US', order_type: 'LO', side: 'Buy', submitted_quantity: '1' },
      cindy: { secrets: { app_key: 'k', app_secret: 's', trade_access_token: 't' } },
    });
    assert.equal(r2.error.data.errorCode, 'TRADING_DISABLED');

    // 3. Write method blocked when tradingEnabled=true but only read-only access_token is present
    const r3 = await sendAndWait({
      jsonrpc: '2.0',
      id: 3,
      method: 'longbridge/cancel_order',
      params: { order_id: '123', _options: { tradingEnabled: true } },
      cindy: { secrets: { app_key: 'k', app_secret: 's', access_token: 'readonly-only' } },
    });
    assert.equal(r3.error.data.errorCode, 'TRADE_CREDENTIALS_MISSING');

    // 4. Read method missing credentials returns structured CREDENTIALS_MISSING
    const r4 = await sendAndWait({
      jsonrpc: '2.0',
      id: 4,
      method: 'longbridge/today_orders',
      params: {},
    });
    assert.equal(r4.error.data.errorCode, 'CREDENTIALS_MISSING');
  } finally {
    child.kill();
  }
});
