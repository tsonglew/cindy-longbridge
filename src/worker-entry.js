'use strict';

const path = require('node:path');
const fs = require('node:fs');
const readline = require('node:readline');
const { createLongbridgeService, PluginError } = require('./longbridge-service');

const MAX_STDOUT_LINE_BYTES = 900 * 1024; // Stay safely under Cindy's 1MB stdout line limit

let cachedSdk = null;

function resolveNativeBindingFilename() {
  if (process.platform === 'darwin' && process.arch === 'arm64') {
    return 'longbridge.darwin-arm64.node';
  }
  if (process.platform === 'darwin' && process.arch === 'x64') {
    return 'longbridge.darwin-x64.node';
  }
  if (process.platform === 'linux' && process.arch === 'x64') {
    return 'longbridge.linux-x64-gnu.node';
  }
  if (process.platform === 'linux' && process.arch === 'arm64') {
    return 'longbridge.linux-arm64-gnu.node';
  }
  if (process.platform === 'win32' && process.arch === 'x64') {
    return 'longbridge.win32-x64-msvc.node';
  }
  return null;
}

function loadLongbridgeSdk() {
  if (cachedSdk) return cachedSdk;

  const nativeName = resolveNativeBindingFilename();
  if (nativeName) {
    const localBindingPath = path.join(__dirname, nativeName);
    if (fs.existsSync(localBindingPath)) {
      cachedSdk = require(localBindingPath);
      return cachedSdk;
    }
  }

  // Fallback for local dev / test environments with node_modules installed
  cachedSdk = require('longbridge');
  return cachedSdk;
}

const service = createLongbridgeService({ loadSdk: loadLongbridgeSdk });

function reply(message) {
  let line = JSON.stringify(message);
  if (Buffer.byteLength(line, 'utf8') > MAX_STDOUT_LINE_BYTES) {
    line = JSON.stringify({
      jsonrpc: '2.0',
      id: message.id ?? null,
      error: {
        code: -32000,
        message: '响应数据体积超过单次传输上限，请减少查询标的或 K 线数量后重试。',
        data: { errorCode: 'RESPONSE_TOO_LARGE' },
      },
    });
  }
  process.stdout.write(line + '\n');
}

async function handleLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return;

  let request;
  try {
    request = JSON.parse(trimmed);
  } catch {
    reply({
      jsonrpc: '2.0',
      id: null,
      error: { code: -32700, message: 'Parse error' },
    });
    return;
  }

  const id = request.id ?? null;
  const method = request.method;
  const params = request.params;
  // Secrets are injected exclusively by Cindy host in request.cindy.secrets
  const secrets = request.cindy?.secrets;

  try {
    const result = await service.handle(method, params, secrets);
    reply({ jsonrpc: '2.0', id, result });
  } catch (err) {
    if (err instanceof PluginError) {
      reply({
        jsonrpc: '2.0',
        id,
        error: {
          code: -32000,
          message: err.message,
          data: {
            errorCode: err.errorCode,
            ...(err.details ? { details: err.details } : {}),
          },
        },
      });
      return;
    }

    reply({
      jsonrpc: '2.0',
      id,
      error: {
        code: -32603,
        message: err?.message || 'Internal worker error',
        data: { errorCode: 'WORKER_ERROR' },
      },
    });
  }
}

readline.createInterface({ input: process.stdin }).on('line', (line) => {
  handleLine(line).catch((err) => {
    process.stderr.write(`[cindy-longbridge] unhandled line error: ${err?.message || err}\n`);
  });
});
