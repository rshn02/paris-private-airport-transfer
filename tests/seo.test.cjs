const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const base='https://www.parisprivateairporttransfer.com';
const aliases={'/':'index.html','/airport':'airport-transfer.html','/disneyland':'disneyland-transfer.html','/long-distance':'long-distance-transfer.html','/hourly':'hourly-service.html'};
const files=[...fs.readdirSync(root).filter(f=>f.endsWith('.html')),...fs.readdirSync(path.join(root,'pages')).filter(f=>f.endsWith('.html')).map(f=>'pages/'+f),...fs.readdirSync(path.join(root,'es')).filter(f=>f.endsWith('.html')).map(f=>'es/'+f),...fs.readdirSync(path.join(root,'it')).filter(f=>f.endsWith('.html')).map(f=>'it/'+f)];
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const attrs=tag=>Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map(m=>[m[1],m[2]]));
const meta=(html,key)=>[...html.matchAll(/<meta\b[^>]*>/g)].map(m=>attrs(m[0])).find(a=>a.name===key||a.property===key)?.content;
const canonical=html=>[...html.matchAll(/<link\b[^>]*>/g)].map(m=>attrs(m[0])).filter(a=>a.rel==='canonical').map(a=>a.href);
const sitemap=[...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
const resolve=url=>{const p=new URL(url,base).pathname;return aliases[p]||(p.endsWith('.html')?p.slice(1):p.slice(1)+'.html');};
const isEs=url=>url===base+'/es'||url.includes('/es/');
const isIt=url=>url===base+'/it'||url.includes('/it/');
const langOf=url=>isEs(url)?'es':isIt(url)?'it':'en';
const plain=html=>html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/g,'').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
test('sitemap has 75 unique, canonical, indexable English, Spanish and Italian pages with complete unique metadata',()=>{
 assert.equal(sitemap.length,75);assert.equal(new Set(sitemap).size,75);assert.equal(sitemap.filter(isEs).length,25);assert.equal(sitemap.filter(isIt).length,25);const titles=new Set(),descriptions=new Set();
 for(const url of sitemap){assert.ok(url.startsWith(base+'/'));assert.ok(!url.endsWith('.html'));const html=read(resolve(url));assert.deepEqual(canonical(html),[url]);assert.ok(!/noindex/i.test(meta(html,'robots')||''));assert.match(html,new RegExp('<html lang="'+langOf(url)+'">'));if(isIt(url))assert.equal(meta(html,'og:locale'),'it_IT',url+' og:locale');assert.equal((html.match(/<h1\b/g)||[]).length,1);
 const title=plain(html.match(/<title>([\s\S]*?)<\/title>/)[1]);const desc=meta(html,'description');assert.ok(title.length>=20&&title.length<=70,title);assert.ok(desc?.length>=80&&desc.length<=175,desc);assert.ok(!titles.has(title));assert.ok(!descriptions.has(desc));titles.add(title);descriptions.add(desc);
 assert.equal(meta(html,'og:url'),url);for(const field of ['og:title','og:description','og:image','og:type','twitter:card','twitter:title','twitter:description','twitter:image'])assert.ok(meta(html,field),url+' '+field);
 }
});
test('all local navigation links and fragments resolve to existing files',()=>{
 for(const file of files){const html=read(file);for(const match of html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>/g)){
  const href=match[1].replace(/&amp;/g,'&');if(!href||href==='#')continue;
  const url=new URL(href,base+'/'+file);if(!['www.parisprivateairporttransfer.com','parisprivateairporttransfer.com'].includes(url.hostname))continue;
  const target=resolve(url.href);assert.ok(fs.existsSync(path.join(root,target)),file+' -> '+href);
  if(url.hash){const id=decodeURIComponent(url.hash.slice(1));assert.ok(read(target).includes('id="'+id+'"'),file+' missing fragment '+href);}
 }}
});
test('JSON-LD parses, FAQ text is visible, business IDs agree and no ratings are fabricated',()=>{
 let questions=0;
 for(const file of files){const html=read(file);const visible=plain(html);const compact=x=>x.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 function walk(x){if(Array.isArray(x)){x.forEach(walk);return;}if(!x||typeof x!=='object')return;
 if(x['@type']==='LocalBusiness')assert.equal(x['@id'],base+'/#business');
 assert.notEqual(x['@type'],'AggregateRating');assert.notEqual(x['@type'],'Review');
 if(x['@type']==='Question'){questions++;assert.ok(compact(visible).includes(compact(x.name)),file+' question');assert.ok(compact(visible).includes(compact(x.acceptedAnswer.text)),file+' answer');}
 Object.values(x).forEach(walk);}
 for(const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))walk(JSON.parse(match[1]));
 }assert.equal(questions,489);
});
test('home targets airport transfers and links contextually to every main route',()=>{
 const html=read('index.html');const main=html.split('<main>')[1].split('</main>')[0];assert.match(plain(main.match(/<h1>([\s\S]*?)<\/h1>/)[1]),/Paris Airport Transfer/);
 for(const route of ['cdg-to-paris','orly-to-paris','beauvais-to-paris','cdg-to-disneyland','orly-to-disneyland','beauvais-to-disneyland','paris-to-disneyland','paris-to-normandy','paris-to-champagne','paris-to-loire-valley'])assert.ok(main.includes('href="/'+route+'"'),route);
 assert.ok(main.includes('href="/hourly"'));assert.ok(!/\b(?:5-star|thousands of|10 years)\b/i.test(main));
});
test('utility noindex is retained and robots permits crawling CSS, JS and noindex pages',()=>{
 for(const file of ['admin.html','manage-booking.html','confirm.html','links.html','preview.html','signature.html','pages/cgv.html','pages/confidentialite.html','es/gestionar-reserva.html','es/condiciones-generales.html','es/privacidad.html','it/gestisci-prenotazione.html','it/condizioni-generali.html','it/privacy.html']){assert.match(meta(read(file),'robots'),/noindex/);assert.ok(!sitemap.includes(base+'/'+file.replace(/\.html$/,'')));}
 assert.ok(!/noindex/.test(meta(read('reservation.html'),'robots')));assert.match(read('robots.txt'),/User-agent: \*/);assert.ok(!/^Disallow:\s*\S/m.test(read('robots.txt')));assert.ok(read('robots.txt').includes('Sitemap: '+base+'/sitemap.xml'));
});
test('existing alias redirects remain permanent and terminate at their canonical hubs',()=>{
 const config=JSON.parse(read('vercel.json'));assert.equal(config.cleanUrls,true);
 for(const r of config.redirects){assert.equal(r.permanent,true);assert.ok(!config.redirects.some(next=>next.source===r.destination));assert.ok(fs.existsSync(path.join(root,resolve(base+r.destination))));}
 for(const r of config.rewrites){assert.ok(!r.destination.endsWith('.html'));assert.ok(fs.existsSync(path.join(root,r.destination.slice(1)+'.html')));}
});
test('commercial navigation includes airport route links in source HTML',()=>{
 for(const url of sitemap){if(['/reservation','/es/reserva','/it/prenotazione'].includes(new URL(url).pathname))continue;const html=read(resolve(url));const nav=html.match(/<nav\b[\s\S]*?<\/nav>/)?.[0];assert.ok(nav,url);const routes=isEs(url)?['es/traslado-aeropuerto-cdg-paris','es/traslado-aeropuerto-orly-paris','es/traslado-aeropuerto-beauvais-paris']:isIt(url)?['it/transfer-aeroporto-cdg-parigi','it/transfer-aeroporto-orly-parigi','it/transfer-aeroporto-beauvais-parigi']:['cdg-to-paris','orly-to-paris','beauvais-to-paris'];for(const route of routes)assert.ok(nav.includes('href="/'+route+'"'),url+' '+route);}
});
test('navigation submenu links to the seven Normandy pages of the same language on every public page',()=>{
 const normandy={
  en:['/paris-to-normandy','/paris-to-bayeux','/cdg-to-bayeux','/paris-to-le-havre','/paris-to-mont-saint-michel','/paris-to-honfleur','/d-day-beaches-private-tour-from-paris'],
  es:['/es/traslado-paris-normandia','/es/traslado-paris-bayeux','/es/traslado-cdg-bayeux','/es/traslado-paris-le-havre','/es/traslado-paris-mont-saint-michel','/es/traslado-paris-honfleur','/es/tour-privado-playas-desembarco-desde-paris'],
  it:['/it/transfer-parigi-normandia','/it/transfer-parigi-bayeux','/it/transfer-cdg-bayeux','/it/transfer-parigi-le-havre','/it/transfer-parigi-mont-saint-michel','/it/transfer-parigi-honfleur','/it/tour-privato-spiagge-sbarco-da-parigi']};
 const missing=[];
 for(const url of sitemap){const nav=read(resolve(url)).match(/<nav\b[\s\S]*?<\/nav>/)?.[0];assert.ok(nav,url);
  // The language switcher links to the current page, so it must not count as a menu entry.
  const menu=nav.replace(/<li class="lang-menu">[\s\S]*?<\/ul><\/li>/,'');assert.ok(!menu.includes('lang-menu'),url+' switcher not removed');
  const hrefs=new Set([...menu.matchAll(/<a\b[^>]*>/g)].map(m=>attrs(m[0]).href));
  for(const route of normandy[langOf(url)])if(!hrefs.has(route))missing.push(new URL(url).pathname+' -> '+route);}
 assert.deepEqual(missing,[]);
});
test('hreflang alternates are reciprocal between English, Spanish and Italian pages',()=>{
 const alts=html=>Object.fromEntries([...html.matchAll(/<link\b[^>]*>/g)].map(m=>attrs(m[0])).filter(a=>a.rel==='alternate'&&a.hreflang).map(a=>[a.hreflang,a.href]));
 const spanish=sitemap.filter(isEs),italian=sitemap.filter(isIt);assert.equal(spanish.length,25);assert.equal(italian.length,25);
 const groups=new Set();
 for(const url of [...spanish,...italian]){const a=alts(read(resolve(url)));const lang=langOf(url);
  assert.deepEqual(Object.keys(a).sort(),['en','es','it','x-default'],url);assert.equal(a[lang],url);assert.ok(sitemap.includes(a.en)&&sitemap.includes(a.es)&&sitemap.includes(a.it),url);assert.equal(a['x-default'],a.en);
  groups.add(JSON.stringify(a));
  for(const other of ['en','es','it']){const b=alts(read(resolve(a[other])));assert.deepEqual(b,a,url+' <-> '+a[other]);}
  for(const other of ['en','es','it'])for(const target of ['en','es','it'])assert.ok(read(resolve(a[other])).includes('href="'+new URL(a[target]).pathname+'" hreflang="'+target+'"'),a[other]+' language switch to '+target);}
 assert.equal(groups.size,25);
});
const LABELS={en:'Change language',es:'Cambiar idioma',it:'Cambia lingua'};
test('every public page has an accessible three-language switcher with valid, reciprocal links',()=>{
 const alts=html=>Object.fromEntries([...html.matchAll(/<link\b[^>]*>/g)].map(m=>attrs(m[0])).filter(a=>a.rel==='alternate'&&a.hreflang).map(a=>[a.hreflang,new URL(a.href).pathname]));
 for(const url of sitemap){const html=read(resolve(url));const nav=html.match(/<nav\b[\s\S]*?<\/nav>/)?.[0];assert.ok(nav,url);
  const menus=nav.match(/<li class="lang-menu">[\s\S]*?<\/ul><\/li>/g)||[];assert.equal(menus.length,1,url+' switcher');const menu=menus[0];assert.ok(!nav.includes('class="lang-switch"'),url+' old switch');
  const lang=langOf(url);const button=attrs(menu.match(/<button\b[^>]*>/)[0]);
  assert.equal(button['aria-label'],LABELS[lang]);assert.equal(button['aria-expanded'],'false');assert.equal(button['aria-controls'],'langMenuList');
  assert.ok(menu.includes('fa-globe'),url+' globe');assert.match(menu,new RegExp('<span class="lang-menu-code">'+lang.toUpperCase()+'</span>'));
  const links=[...menu.matchAll(/<a\b[^>]*>/g)].map(m=>attrs(m[0]));assert.deepEqual(links.map(a=>a.hreflang),['en','es','it'],url);assert.deepEqual(links.map(a=>a.lang),['en','es','it'],url);
  assert.deepEqual([...menu.matchAll(/<a\b[^>]*>([^<]*)/g)].map(m=>m[1]),['English','Español','Italiano'],url);
  const current=links.filter(a=>a['aria-current']==='page');assert.equal(current.length,1,url+' current');assert.equal(current[0].hreflang,lang);
  for(const a of links)assert.ok(fs.existsSync(path.join(root,resolve(base+a.href))),url+' -> '+a.href);
  const own=new URL(url).pathname;const alt=alts(html);const target=Object.fromEntries(links.map(a=>[a.hreflang,a.href]));
  assert.equal(target[lang],own,url+' current target');
  for(const other of ['en','es','it'])if(other!==lang)assert.equal(target[other],alt[other]||{en:'/',es:'/es',it:'/it'}[other],url+' '+other+' target');
 }
 for(const file of ['admin.html','manage-booking.html','confirm.html','links.html','preview.html','signature.html','pages/cgv.html','pages/confidentialite.html','es/gestionar-reserva.html','es/condiciones-generales.html','es/privacidad.html','it/gestisci-prenotazione.html','it/condizioni-generali.html','it/privacy.html'])assert.ok(!read(file).includes('class="lang-menu"'),file+' must not get the switcher');
});
