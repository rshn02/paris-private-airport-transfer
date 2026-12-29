const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const base = 'https://www.parisprivateairporttransfer.com';
const businessId = base + '/#business';
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const files = [
  ...fs.readdirSync(root).filter(f => f.endsWith('.html')),
  ...['pages', 'es', 'it'].flatMap(d => fs.readdirSync(path.join(root, d)).filter(f => f.endsWith('.html')).map(f => d + '/' + f)),
];
const jsonLd = html => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
const types = x => [].concat(x?.['@type'] || []);
function walk(x, visit, key) {
  if (Array.isArray(x)) return x.forEach(v => walk(v, visit, key));
  if (!x || typeof x !== 'object') return;
  visit(x, key);
  for (const [k, v] of Object.entries(x)) walk(v, visit, k);
}

test('no JSON-LD provider is a LocalBusiness without an address; providers reference #business', () => {
  let providers = 0;
  const bad = [];
  for (const file of files) {
    for (const data of jsonLd(read(file))) {
      walk(data, (node, key) => {
        if (key !== 'provider') return;
        providers++;
        if (types(node).includes('LocalBusiness') && !node.address) bad.push(file);
        if (node['@id'] !== businessId) bad.push(file + ' provider id');
      });
    }
  }
  assert.ok(providers >= 60, `only ${providers} providers found`);
  assert.deepEqual(bad, []);
});

test('every LocalBusiness node has a PostalAddress and the main entity is complete', () => {
  for (const file of files) {
    for (const data of jsonLd(read(file))) {
      walk(data, node => {
        if (!types(node).includes('LocalBusiness')) return;
        assert.equal(node.address?.['@type'], 'PostalAddress', file);
        assert.equal(node.address.addressCountry, 'FR', file);
        for (const field of ['name', 'url', 'logo', 'telephone', 'email', 'areaServed']) assert.ok(node[field], `${file} ${field}`);
        assert.ok(Array.isArray(node.sameAs) && node.sameAs.length, `${file} sameAs`);
        assert.ok(node.sameAs.includes('https://www.google.com/maps?cid=7743122784723586184'), `${file} Google Business Profile`);
      });
    }
  }
});

test('indexable pages have meta descriptions of at most 160 characters', () => {
  const aliases = { '/': 'index.html' };
  for (const r of JSON.parse(read('vercel.json')).rewrites) aliases[r.source] = r.destination.slice(1) + '.html';
  const decode = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const tooLong = [];
  for (const [, url] of read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)) {
    const route = new URL(url).pathname;
    const html = read(aliases[route] || route.slice(1) + '.html');
    const desc = decode(html.match(/<meta\s+name="description"\s+content="([^"]*)"/)[1]);
    if ([...desc].length > 160) tooLong.push(`${route} (${[...desc].length})`);
  }
  assert.deepEqual(tooLong, []);
});

test('IndexNow key file is published and the submit payload covers the sitemap', () => {
  const { buildPayload, HOST } = require('../scripts/indexnow-submit.cjs');
  const payload = buildPayload();
  assert.equal(payload.host, HOST);
  assert.equal(payload.keyLocation, `https://${HOST}/${payload.key}.txt`);
  assert.ok(require('../scripts/public-files.json').files.includes(payload.key + '.txt'));
  const locs = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(payload.urlList, [...new Set(locs)]);
  assert.ok(!/indexnow/i.test(read('scripts/build-public.cjs')), 'IndexNow must stay out of the build');
});
