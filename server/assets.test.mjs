import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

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
      if (!/^https?:\/\//i.test(ref) && !ref.startsWith('/socket.io/')) {
        assets.push(ref);
      }
    }
  }
  return assets;
}

test('index.html CSS/JS assets exist and share one ?v= release version', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const assets = extractLocalAssets(html);
  assert.ok(assets.length >= 3, 'index.html should reference fonts/fonts.css, style.css, and js/main.js');

  const versions = new Set();
  for (const rawRef of assets) {
    const url = new URL(rawRef, 'http://localhost');
    const diskPath = path.join(ROOT_DIR, url.pathname.replace(/^\/+/, ''));
    assert.ok(fs.existsSync(diskPath), `missing asset ${url.pathname}`);

    const v = url.searchParams.get('v');
    assert.ok(v && v.trim().length > 0, `${url.pathname} is missing ?v= version`);
    versions.add(v);
  }

  assert.equal(versions.size, 1, `Expected a single ?v= version, got: ${[...versions].join(', ')}`);
});
