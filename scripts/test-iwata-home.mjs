import fs from 'node:fs';
import assert from 'node:assert/strict';
import { matchDistricts } from '../assets/iwata-calendar.mjs';
import { searchSite } from '../assets/site-search.mjs';

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const calendar = read('kurashi-calendar/index.html');
const guide = read('life/start-living/garbage-sorting-calendar/index.html');
const rows = [...calendar.matchAll(/<option value="([^"]+)" data-areas="([^"]+)">([^<]+)<\/option>/g)]
  .map(([,value,areas,textContent]) => ({value,dataset:{areas},textContent}));
assert.equal(rows.length, 25);
assert.equal(new Set(rows.map(r=>r.value)).size, 25);
for (const row of rows) {
  assert.ok(guide.includes('href="' + row.value + '">' + row.textContent + '（PDF）</a>　' + row.dataset.areas + '</li>'), row.textContent);
}
for (const [name, expected] of [['今之浦',[2]],['磐田市掛塚',[15]],['豊田地域',[18,19,20,21,22,23]],['金洗',[16,17]],['合代島',[25]],['１４番',[14]],['xyz',[]]]) {
  assert.deepEqual(matchDistricts(rows,name).map(r=>rows.indexOf(r)+1),expected,name);
}
const home=read('index.html');
assert.equal((home.match(/class="top-task"/g)||[]).length,10);
assert.equal((home.match(/class="category"/g)||[]).length,13);
assert.ok(home.indexOf('id="site-search-input"')<home.indexOf('id="weekend-events"'));
assert.ok(!home.includes('本日12月3日') && !home.includes('logoform.jp/form/dWNN/1883743'));
const guides = JSON.parse(read('search-index.json'));
for (const [query, url] of [['暮らしカレンダー','/kurashi-calendar/'],['ごみ分別クイック検索','/tools/gomi-search/'],['陸上養殖エビ','/life/work-life/start-business/iwata-food-symphony-2026/']]) {
  assert.equal(searchSite(guides,query).guides[0].href,url);
}
console.log('PASS: all 25 collection sheets, 7 district searches, navigation and search destinations');
