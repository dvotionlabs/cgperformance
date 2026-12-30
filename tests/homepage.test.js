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
