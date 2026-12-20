const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const ctx = vm.createContext({});
vm.runInContext(read('js/pricing.js') + ';this.PRICING=PRICING;', ctx);
const PRICING = ctx.PRICING;
const jsonLd = html => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
const faqNodes = html => jsonLd(html).flatMap(d => [d, ...(d['@graph'] || [])]).filter(n => n['@type'] === 'FAQPage');
const euros = s => [...s.matchAll(/€\s?(\d+)|(\d+)\s?€/g)].map(m => Number(m[1] || m[2]));

const hubs = {
  airport: { files: ['airport-transfer.html', 'es/traslado-aeropuerto.html', 'it/transfer-aeroporto.html'], services: ['cdg-paris', 'orly-paris', 'beauvais-paris'] },
  disneyland: { files: ['disneyland-transfer.html', 'es/traslado-disneyland.html', 'it/transfer-disneyland.html'], services: ['cdg-disney', 'orly-disney', 'paris-disney', 'beauvais-disney'] },
};

for (const [name, { files, services }] of Object.entries(hubs)) {
  test(`${name} hubs answer price and journey time up front, matching the booking grid`, () => {
    for (const file of files) {
      const html = read(file);
      const table = html.match(/<section class="quick-answers-section"[\s\S]*?<\/section>/)?.[0];
      assert.ok(table, file + ' quick answers');
      assert.ok(html.indexOf('quick-answers-section') < html.indexOf('class="faq-section"'), file + ' answers before FAQ');
      const rows = [...table.matchAll(/<tr><th scope="row">[\s\S]*?<\/tr>/g)].map(m => euros(m[0]));
      assert.deepEqual(rows, services.map(s => [PRICING[s][1], PRICING[s][8]]), file);
      const faq = faqNodes(html);
      assert.equal(faq.length, 1, file + ' FAQPage');
      const first = faq[0].mainEntity[0].acceptedAnswer.text;
      for (const s of services) assert.ok(euros(first).includes(PRICING[s][1]), `${file} first answer ${s}`);
    }
  });
}

test('hourly pages state the package prices in the lead and in an FAQPage', () => {
  const prices = [PRICING['dispo-4h'].default, PRICING['dispo-8h'].default, PRICING['dispo-10h'].default];
  for (const file of ['hourly-service.html', 'es/chofer-por-horas.html', 'it/autista-a-ore.html']) {
    const html = read(file);
    const lead = html.match(/<h1>[\s\S]*?<\/h1>\s*<p>([\s\S]*?)<\/p>/)[1];
    assert.deepEqual(euros(lead), prices, file + ' lead');
    const faq = faqNodes(html);
    assert.equal(faq.length, 1, file);
    assert.deepEqual(euros(faq[0].mainEntity[0].acceptedAnswer.text), prices, file + ' FAQ');
  }
});

test('home pages answer journey times and Disneyland prices in their FAQ', () => {
  for (const file of ['index.html', 'es.html', 'it.html']) {
    const texts = faqNodes(read(file))[0].mainEntity.map(q => q.acceptedAnswer.text);
    assert.ok(texts.some(t => /45–60/.test(t) && /30–45/.test(t)), file + ' journey times');
    assert.ok(texts.some(t => euros(t).includes(PRICING['cdg-disney'][1]) && euros(t).includes(PRICING['paris-disney'][1])), file + ' Disneyland');
  }
});
