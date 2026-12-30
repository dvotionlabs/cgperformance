const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname,'..');
const html = file => fs.readFileSync(path.join(root, file),'utf8');
const home = html('index.html');
const shoes = html('shoe-list.html');
const ids = [...shoes.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,new Set(ids).size);
assert.ok(home.includes('href="/shoe-list"'));
assert.ok(shoes.includes('href="/?topic=footwear#enquire"'));
assert.ok(html('sitemap.xml').includes('cgperformance.fit/shoe-list<'));
for(const [,ref] of shoes.matchAll(/(?:aria-labelledby|aria-controls)="([^"]+)"/g)) assert.ok(ids.includes(ref),ref);
for(const [,url] of shoes.matchAll(/(?:src|href)="([^"]+)"/g)){
  if (url.startsWith('#')) assert.ok(ids.includes(url.slice(1)),url);
  else if(url.startsWith('/') && url.includes('#')) assert.ok(home.includes('id="'+url.split('#')[1]+'"'),url);
  else if(url.startsWith('/') && url!=='/') assert.ok(fs.existsSync(path.join(root,url.includes('.')?url:url+'.html')),url);
}
const models = new Map();
for(const category of ['early','middle','late']){
  const block = shoes.split('id="'+category+'-shoes"')[1].split('</section>')[0];
  const entries = [...block.matchAll(/data-activity="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(entries,['walk','road','trail','gym']);
  for(const [,url,name] of block.matchAll(/<a href="(https:[^"]+)" target="_blank" rel="noopener noreferrer">([^<]+)<\/a>/g)){
    if (models.has(name)) assert.equal(url,models.get(name));
    models.set(name,url);
  }
}
assert.equal(models.size,13);
assert.ok(models.get('Brooks Adrenaline GTS 24').endsWith('/adrenaline-gts-24/110437.html'));
assert.ok(shoes.includes('https://shoe-list.ianoskarkatanec.com/'));
console.log('Checked 13 footwear models, 12 activity groups, navigation, accessibility references, assets and attribution');
