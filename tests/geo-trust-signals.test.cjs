const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const base = 'https://www.parisprivateairporttransfer.com';
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const jsonLd = html => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
const nodes = html => jsonLd(html).flatMap(d => d['@graph'] || [d]);

test('the business entity on each home page carries verifiable identity details', () => {
  for (const file of ['index.html', 'es.html', 'it.html']) {
    const business = nodes(read(file)).find(n => n['@type'] === 'LocalBusiness');
    assert.equal(business['@id'], base + '/#business', file);
    assert.equal(business.name, 'Paris Private Airport Transfer', file);
    assert.equal(business.legalName, 'A.R.T.S.', file);
    assert.equal(business.address.addressLocality, "Saint-Leu-d'Esserent", file);
    assert.equal(business.address.postalCode, '60340', file);
    assert.equal(business.address.addressCountry, 'FR', file);
    assert.deepEqual(business.openingHoursSpecification.dayOfWeek.length, 7, file);
    const ids = Object.fromEntries(business.identifier.map(i => [i.propertyID, i.value]));
    assert.equal(ids.SIRET, '82204384000013', file);
    assert.equal(ids['Registre VTC'], 'EVTC060166519', file);
    assert.ok(business.priceRange, file);
    assert.ok(nodes(read(file)).some(n => n['@type'] === 'FAQPage'), file + ' FAQPage');
  }
});

test('every public footer shows the SIRET and VTC registration and links to the About page', () => {
  const manifest = require('../scripts/public-files.json').files.filter(f => f.endsWith('.html'));
  for (const file of manifest) {
    const html = read(file);
    if (!html.includes('<footer')) continue;
    const footer = html.slice(html.indexOf('<footer'), html.indexOf('</footer>'));
    assert.match(footer, /A\.R\.T\.S\. · SIRET 822 043 840 00013/, file);
    assert.match(footer, /EVTC060166519/, file);
    assert.match(footer, /href="\/(?:about|es\/sobre-nosotros|it\/chi-siamo)"/, file);
  }
});

test('About pages exist in three languages and describe the registered business', () => {
  for (const [file, url] of [['about.html', '/about'], ['es/sobre-nosotros.html', '/es/sobre-nosotros'], ['it/chi-siamo.html', '/it/chi-siamo']]) {
    const html = read(file);
    assert.match(html, new RegExp('rel="canonical"\\s+href="' + base + url + '"'), file);
    assert.match(html, /822 043 840 00013/, file);
    assert.match(html, /<dt>(?:Legal name|Razón social|Ragione sociale)<\/dt><dd>A\.R\.T\.S\.<\/dd>/, file);
    assert.match(html, /EVTC060166519/, file);
    assert.match(html, /Saint-Leu-d'Esserent \(60340\)/, file);
    const page = nodes(html).find(n => n['@type'] === 'AboutPage');
    assert.equal(page.mainEntity['@id'], base + '/#business', file);
    assert.doesNotMatch(html, /carousel/i, file + ' must not keep the fleet carousel');
  }
});

test('llms.txt is published and only links to sitemap URLs', () => {
  assert.ok(require('../scripts/public-files.json').files.includes('llms.txt'));
  const sitemap = new Set([...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]));
  const links = [...read('llms.txt').matchAll(/\((https:\/\/[^)]+)\)/g)].map(m => m[1]);
  assert.ok(links.length >= 10);
  for (const link of links) assert.ok(sitemap.has(link), link);
  assert.match(read('llms.txt'), /EVTC060166519/);
  assert.match(read('llms.txt'), /Legal name: A\.R\.T\.S\./);
});

test('Orly and Beauvais comparison tables show the fares of the pricing engine for 1-8 passengers', () => {
  const context = vm.createContext({ console, document: { documentElement: { lang: 'en' } }, window: {} });
  vm.runInContext(read('js/pricing.js') + ';this.__p = PRICING;', context);
  const pricing = context.__p;
  const pages = {
    'orly-paris': ['orly-to-paris.html', 'es/traslado-aeropuerto-orly-paris.html', 'it/transfer-aeroporto-orly-parigi.html'],
    'beauvais-paris': ['beauvais-to-paris.html', 'es/traslado-aeropuerto-beauvais-paris.html', 'it/transfer-aeroporto-beauvais-parigi.html'],
  };
  for (const [service, files] of Object.entries(pages)) {
    for (const file of files) {
      const table = read(file).match(/cdg-paris-compare-table[\s\S]*?<\/table>/)?.[0];
      assert.ok(table, file + ' comparison table');
      const shown = new Map();
      for (const m of table.matchAll(/<th scope="row">([\d–]+)<\/th><td class="cdg-paris-price">(?:€)?(\d+)(?: €)?</g)) {
        const [lo, hi] = m[1].split('–').map(Number);
        for (let n = lo; n <= (hi || lo); n++) shown.set(n, Number(m[2]));
      }
      assert.deepEqual([...shown.keys()], [1, 2, 3, 4, 5, 6, 7, 8], file);
      for (const [n, price] of shown) assert.equal(pricing[service][n], price, `${file} pax ${n}`);
      assert.match(read(file), /19 (?:December|de diciembre de|dicembre) 2026/, file + ' check date');
    }
  }
});

test('legal pages name A.R.T.S. as the provider and data controller', () => {
  for (const file of ['pages/cgv.html', 'es/condiciones-generales.html', 'it/condizioni-generali.html', 'pages/confidentialite.html', 'es/privacidad.html', 'it/privacy.html']) {
    assert.match(read(file), /A\.R\.T\.S\./, file);
  }
});
