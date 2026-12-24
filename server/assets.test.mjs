import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function walkAssets(dir, base, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkAssets(full, base, out);
    else if (/\.(css|js|mjs)$/i.test(ent.name)) out.push(path.relative(base, full).replace(/\\/g, '/'));
  }
  return out;
}

function computeContentHash() {
  let files = [];
  for (const d of ['style.css', 'fonts', 'js']) {
    const p = path.join(ROOT_DIR, d);
    if (!fs.existsSync(p)) continue;
    if (fs.statSync(p).isDirectory()) files.push(...walkAssets(p, ROOT_DIR));
    else files.push(d);
  }
  files = [...new Set(files)].sort();
  const h = crypto.createHash('sha256');
  for (const f of files) {
    h.update(f + '\0');
    h.update(fs.readFileSync(path.join(ROOT_DIR, f)));
  }
  return h.digest('hex').slice(0, 8);
}

function extractLocalAssets(html) {
  const assets = [];
  const patterns = [
    /<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["']/gi,
    /<script\b[^>]*src=["']([^"']+)["']/gi,
  ];
  for (const re of patterns) {
    let match;
    while ((match = re.exec(html)) !== null) {
      const ref = match[1];
      if (!/^https?:\/\//i.test(ref) && !ref.startsWith('/socket.io/')) assets.push(ref);
    }
  }
  return assets;
}

test('index.html CSS/JS assets exist and match current content-hash ?v=', () => {
  const expectedHash = computeContentHash();
  const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const assets = extractLocalAssets(html);
  assert.ok(assets.length >= 3);

  for (const rawRef of assets) {
    const url = new URL(rawRef, 'http://localhost');
    const diskPath = path.join(ROOT_DIR, url.pathname.replace(/^\/+/, ''));
    assert.ok(fs.existsSync(diskPath), `missing asset ${url.pathname}`);
    const v = url.searchParams.get('v');
    assert.equal(v, expectedHash, `${url.pathname} ?v=${v} is stale; expected content hash ${expectedHash}`);
  }
});
