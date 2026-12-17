'use strict';

// Manual IndexNow submission, to run after a production deployment (never part
// of the build): node scripts/indexnow-submit.cjs [--dry-run]
// Reads every <loc> from sitemap.xml and sends them in one request to the
// shared IndexNow endpoint (Bing, Yandex, Seznam, Naver, Yep...).

const fs = require('node:fs');
const path = require('node:path');

const HOST = 'www.parisprivateairporttransfer.com';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const root = path.resolve(__dirname, '..');

function findKey(dir = root) {
  const keys = fs.readdirSync(dir).filter(f => /^[a-f0-9]{32}\.txt$/.test(f));
  if (keys.length !== 1) throw new Error(`Expected exactly one IndexNow key file at the root, found ${keys.length}`);
  const key = keys[0].slice(0, -4);
  if (fs.readFileSync(path.join(dir, keys[0]), 'utf8').trim() !== key) throw new Error('IndexNow key file content must equal its name');
  return key;
}

function sitemapUrls(dir = root) {
  const xml = fs.readFileSync(path.join(dir, 'sitemap.xml'), 'utf8');
  const urls = [...new Set([...xml.matchAll(/<loc>\s*(.*?)\s*<\/loc>/g)].map(m => m[1].replace(/&amp;/g, '&')))];
  for (const url of urls) {
    if (new URL(url).host !== HOST) throw new Error(`URL outside ${HOST}: ${url}`);
  }
  return urls;
}

function buildPayload(dir = root) {
  const key = findKey(dir);
  return { host: HOST, key, keyLocation: `https://${HOST}/${key}.txt`, urlList: sitemapUrls(dir) };
}

async function main() {
  const payload = buildPayload();
  console.log(`${payload.urlList.length} URLs, key file ${payload.keyLocation}`);
  if (process.argv.includes('--dry-run')) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }
  const keyCheck = await fetch(payload.keyLocation);
  if (!keyCheck.ok || (await keyCheck.text()).trim() !== payload.key) {
    throw new Error(`Key file not served correctly at ${payload.keyLocation} (HTTP ${keyCheck.status}). Deploy first.`);
  }
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });
  const body = await response.text();
  console.log(`IndexNow HTTP ${response.status}${body ? ': ' + body : ''}`);
  // 200 = accepted, 202 = accepted, key validation pending.
  if (![200, 202].includes(response.status)) process.exitCode = 1;
}

if (require.main === module) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { buildPayload, findKey, sitemapUrls, HOST };
