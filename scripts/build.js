'use strict';

const esbuild = require('esbuild');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const PLUGIN_NODE_DIR = path.join(ROOT, 'plugin', 'node');

async function build() {
  fs.mkdirSync(PLUGIN_NODE_DIR, { recursive: true });

  await esbuild.build({
    entryPoints: [path.join(ROOT, 'src', 'worker-entry.js')],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    outfile: path.join(PLUGIN_NODE_DIR, 'worker.cjs'),
    external: ['longbridge', '*.node'],
    legalComments: 'none',
  });

  // Copy native N-API binding(s) present in node_modules into plugin/node/
  const candidates = [
    ['longbridge-darwin-arm64', 'longbridge.darwin-arm64.node'],
    ['longbridge-darwin-x64', 'longbridge.darwin-x64.node'],
    ['longbridge-linux-x64-gnu', 'longbridge.linux-x64-gnu.node'],
    ['longbridge-linux-arm64-gnu', 'longbridge.linux-arm64-gnu.node'],
    ['longbridge-win32-x64-msvc', 'longbridge.win32-x64-msvc.node'],
  ];

  let copied = 0;
  for (const [pkg, file] of candidates) {
    const src = path.join(ROOT, 'node_modules', pkg, file);
    if (fs.existsSync(src)) {
      const dst = path.join(PLUGIN_NODE_DIR, file);
      fs.copyFileSync(src, dst);
      copied += 1;
      console.log(`Copied native binding: ${file}`);
    }
  }

  if (copied === 0) {
    throw new Error('No longbridge native .node binding found in node_modules.');
  }

  console.log('Built plugin/node/worker.cjs successfully.');
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
