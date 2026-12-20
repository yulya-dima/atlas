'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {test} = require('node:test');
const ui = require('../atlas-ui.js');
const read = p => fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const index = read('index.html');
const places = JSON.parse(index.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1]);
const by = slug => places.find(p => p.якорь===slug);
const cityPoints = city => JSON.parse(read('g/'+city+'.html').match(/var t=(\[\[.*?\]\])(?=[,;])/)[1]);
const checkScripts = html => {for(const [_,script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(script);};

test('published entrypoints still parse and have all two hero anchor targets', () => {
  for(const file of ['index.html','g/baku.html','g/bangkok.html','v/YcDB7Qpha14.html'])checkScripts(read(file));
  assert.match(index, /id="findPlace" href="#q"/);
  assert.match(index, /id="tools"/);
  assert.match(index, /id="plates"/);
  assert.match(read('m/plyazh-dzhomten.html'), /href="\.\.\/#plyazh-dzhomten">На карте атласа/);
});

test('same market has one card, both clips and separately sourced prices; both URL forms survive', () => {
  const p=by('rynok-meklong');
  assert.equal(places.length,736);
  assert.equal(by('rynok-na-relsah-mekhlong'),undefined);
  assert(p.старые_якоря.includes('rynok-na-relsah-mekhlong'));
  assert.equal(p.город,'Самутсонгкхрам');
  assert.deepEqual(p.видео.map(v=>[v.id,v.сек]),[['NZP37p2vnak',1089],['YcDB7Qpha14',0]]);
  assert.deepEqual(p.цены.map(c=>[c.стоимость,c.по_ролику]),[['120 бат','2026-02-06'],['160 бат','2024-04-08']]);
  assert.equal(ui.exactPoint(p),false);
  const a=read('m/rynok-na-relsah-mekhlong.html'), m=read('m/rynok-meklong.html');
  assert.match(a,/rel="canonical" href="[^"]+\/rynok-meklong.html"/);
  assert.match(a,/http-equiv="refresh" content="0;url=rynok-meklong.html"/);
  assert.match(a,/<a href="rynok-meklong.html">открыть место<\/a>/);
  for(const part of ['120 бат','160 бат','февраль 2026','апрель 2024','NZP37p2vnak?t=1089','YcDB7Qpha14?t=0','Самутсонгкхрам'])assert(m.includes(part),part);
  assert(!m.includes('Маршрут в Google'));
  assert(!cityPoints('bangkok').some(p=>/^rynok-(?:meklong|na-relsah-mekhlong)$/.test(p[3])));
  assert(read('v/YcDB7Qpha14.html').includes('href="../m/rynok-meklong.html"'));
  assert(!read('sitemap.xml').includes('/m/rynok-na-relsah-mekhlong.html'));
});

test('precise Medalyon and film location, no zero-distance clutter or fake destination', () => {
  const p=by('restoran-medalon');
  assert.equal(p.адрес,'ул. Мухаммеда Нахчывани, 14, Баку');
  assert.deepEqual([p.lat,p.lng],[40.383101,49.826198]);
  assert.equal(ui.exactPoint(p),true);
  assert.deepEqual(cityPoints('baku').find(q=>q[3]===p.якорь),[p.lat,p.lng,p.название,p.якорь]);
  const m=read('m/'+p.якорь+'.html');
  assert.match(m,/destination=40\.383101,49\.826198/);
  assert.match(m,/"streetAddress":"ул\. Мухаммеда Нахчывани, 14, Баку"/);
  assert(!m.includes('— 0 м'));
  for(const slug of ['apteka-chikanu','ulitsa-gde-snimali-film-brilliantovaya-ruka']){
    assert.equal(ui.exactPoint(by(slug)),true);
    assert.deepEqual([by(slug).lat,by(slug).lng],[40.364097,49.833331]);
    assert.equal(ui.routePoint(by(slug)),false);
    assert(!read('m/'+slug+'.html').includes('Маршрут в Google'));
  }
  const unmapped=places.find(p=>!ui.hasPoint(p));
  if(unmapped)assert(!read('m/'+unmapped.якорь+'.html').includes('Маршрут в Google'));
});

test('only independently sourced price dates are labelled', () => {
  assert.match(ui.priceSource({по_ролику:'2026-02-06'}),/февраль 2026/);
  assert.equal(ui.priceSource({по_ролику:'2026-02-31'}),'');
  assert.equal(ui.priceSource({годцен:'2026',стоимость:'109 бат'}),'');
  assert.doesNotMatch(index,/У каждого места — минута/);
  const noVideo=by('ban-phe-pier');
  assert.equal(noVideo.видео.length,0);
  assert(!read('m/'+noVideo.якорь+'.html').includes('Смотреть в наших роликах'));
  assert(!read('m/plyazh-dzhomten.html').includes('Цены на 2026 год'));
});

test('fresh counter uses the stated Novosibirsk day; bad dates never hide a valid total', () => {
  const now=new Date('2026-12-19T17:15:00Z');
  const current={сегодня:0,всего:108,обновлено:'20.12.2026 00:10'};
  assert.deepEqual(ui.counterValues(current,now),{day:0,total:108,asOf:'20.12.2026'});
  assert.equal(ui.counterValues({...current,обновлено:'19.12.2026 23:59'},now).day,null);
  assert.deepEqual(ui.counterValues({...current,обновлено:'30.02.2026 00:10'},now),{day:null,total:108,asOf:''});
  assert.deepEqual(ui.counterValues({всего:0},now),{day:null,total:0,asOf:''});
  assert.equal(ui.counterValues({...current,обновлено:'21.12.2026'},now).day,null);
  assert.equal(ui.counterValues({...current,обновлено:'20.12.2026 26:59'},now).day,null);
  assert.equal(ui.counterValues({всего:'107'},now),null);
  assert.deepEqual(ui.counterValues(JSON.parse(read('counter.json')),new Date('2026-12-20T01:39:00Z')),
    {day:null,total:107,asOf:'28.11.2026'});
});

test('clipboard distinguishes resolution, rejection and missing API', async () => {
  let written;
  assert.equal(await ui.copyCoordinates({writeText: async value => { written=value; }},'40.383101,49.826198'),true);
  assert.equal(written,'40.383101,49.826198');
  assert.equal(await ui.copyCoordinates({writeText: async () => {throw Error('disabled');}},written),false);
  assert.equal(await ui.copyCoordinates(undefined,written),false);
});
