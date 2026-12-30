const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const fromRoot = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = fromRoot('index.html');
const window = {};
vm.runInNewContext(fromRoot('services.js'), { window });
const { services } = window.CG_CONFIG;
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(new Set(ids).size, ids.length, 'unique IDs');
for (const [,id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id), id);
for (const [,id] of html.matchAll(/(?:for|aria-labelledby|aria-describedby|aria-controls)="([^"]+)"/g)) assert.ok(ids.includes(id), id);
for (const [,asset] of html.matchAll(/(?:src|href)="\/(assets\/[^"]+|[^"]+\.(?:css|js))"/g)) assert.ok(fs.existsSync(path.join(__dirname,'..',asset)),asset);
for (const [,id,price,field] of html.matchAll(/data-price="([^.]+)\.([a-zA-Z]+)">(?:&pound;|£)([\d,]+)/g)){
  assert.equal(Number(field.replace(/,/g,''))*100,services[id][price],id);
}
const buys = [...html.matchAll(/data-checkout="([^"]+)"/g)].map(m=>m[1]);
assert.deepEqual(buys.sort(),Object.keys(services).sort());
for(const id of buys) assert.ok(html.includes('<option>'+services[id].enquiryValue+'</option>'),id);
for(const {destination} of JSON.parse(fromRoot('vercel.json')).redirects){
  if(destination.startsWith('/#')) assert.ok(ids.includes(destination.slice(2)),destination);
}
assert.ok(html.includes('action="/api/enquiry"'));
const graph = JSON.parse(html.split('<script type="application/ld+json">')[1].split('</script>')[0])['@graph'];
for (const [id, anchor, type, amount] of [
  ['initial-consultation', 'initial-consultation', 'one-time', 15000],
  ['online-coaching-monthly', 'online-coaching', 'subscription', 20000],
  ['movement-strategy-analysis', 'movement-strategy-analysis', 'one-time', 15000],
]) {
  assert.equal(services[id].amount, amount);
  assert.equal(services[id].type, type);
  assert.ok(html.includes('data-enquire="' + id + '"'));
  const { offers } = graph.find(entry => entry['@id'] === 'https://cgperformance.fit/#' + anchor + '-service');
  assert.equal(offers.url, 'https://cgperformance.fit/#' + anchor);
  assert.equal(offers.priceCurrency, 'GBP');
  assert.equal(Number(offers.price)*100, amount);
}
assert.doesNotMatch(html + fromRoot('services.js') + fromRoot('terms.html'), /virtual|(?:£|&pound;)350/i);
console.log('Checked links, assets, form labels, redirects, structured data and all '+buys.length+' coaching options');

const site = 'https://cgperformance.fit/';
const sitemapUrls = [...fromRoot('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
const robots = fromRoot('robots.txt');
assert.ok(robots.includes('Sitemap: '+site+'sitemap.xml'));
assert.ok(sitemapUrls.includes(site) && sitemapUrls.includes(site+'shoe-list'));
assert.equal(new Set(sitemapUrls).size, sitemapUrls.length);
for (const url of sitemapUrls) {
  assert.ok(url.startsWith(site) && !/[?#]/.test(url));
  const file = (url.slice(site.length) || 'index')+'.html';
  const page = fromRoot(file);
  assert.equal(page.match(/<link rel="canonical" href="([^"]+)"/)?.[1], url);
  assert.doesNotMatch(page, /noindex|Private preview/i);
  assert.equal((page.match(/<h1[ >]/g)||[]).length,1);
  for (const [,path] of robots.matchAll(/^Disallow:\s*(\/\S*)/gm)) {
    assert.ok(!new URL(url).pathname.startsWith(path), 'Blocked sitemap URL '+url);
  }
}
const title = html.match(/<title>(.*?)<\/title>/)[1];
assert.match(title,/Personal Training in London/i);
assert.match(html,/<h1[^>]*>Personal training in London/i);
const byId = new Map(graph.map(item=>[item['@id'], item]));
assert.equal(byId.size, graph.length);
const page = byId.get(site+'#webpage');
assert.equal(page.name, title);
assert.equal(page.url,site);
assert.equal(byId.get(page.isPartOf['@id']).name,'CG Performance');
const training = byId.get(page.mainEntity['@id']);
assert.equal(training.serviceType, 'Personal training');
const city = byId.get(site+'#business').areaServed;
assert.equal(city.name, 'London');
assert.equal(training.areaServed['@id'], city['@id']);
const venues = training.availableChannel.map(channel => byId.get(channel.serviceLocation['@id']));
assert.deepEqual(venues.map(v=>v.name).sort(), ['UNTIL Liverpool Street','UNTIL Marylebone']);
for (const venue of venues) {
  assert.equal(venue['@type'],'Place');
  assert.ok(html.includes([venue.address.streetAddress,'London '+venue.address.postalCode].join(', ')));
}
console.log('Checked canonical pages, London training metadata and both studio addresses');
