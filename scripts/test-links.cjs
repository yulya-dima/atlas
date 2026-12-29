'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {indexData}=require('./atlas-geodata.cjs');
const {badVideos,wrongBeer,partOne,citySamples,correctCatalogue}=require('./atlas-link-fixes.cjs');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const places=indexData(read('index.html')).records.map(r=>r.value);
const bySlug=new Map(places.map(p=>[p.якорь,p]));
const dirs=['m','g','v'];
const pages=dirs.flatMap(dir=>fs.readdirSync(path.join(root,dir)).filter(f=>f.endsWith('.html')).map(f=>dir+'/'+f));
test('all place, city and video links lead to real pages; the city groups contain their own places',()=>{
  let found=0;
  for(const file of pages)for(const match of read(file).matchAll(/\bhref="(?:\.\.\/)?([mgv]\/[\w-]+\.html)"/g)){
    assert(fs.existsSync(path.join(root,match[1])),file+' points to '+match[1]);found++;
  }
  assert(found>1800);
  const city=read('g/novosibirsk.html');
  assert.match(city,/aeroport-tolmachevo\.html/);
  assert.match(city,/restoran-hochu-puri\.html/);
  assert.doesNotMatch(city,/chiang-mai-elephant-village/);
  assert.match(read('g/chiang-may.html'),/href="pattayya\.html"/);
  for(const slug of ['fruktovaya-plantatsiya-fruit-garden','chiang-mai-elephant-village']){
    assert.match(read('m/'+slug+'.html'),/href="\.\.\/g\/pattayya\.html">Все наши места: Паттайя/);
    assert.doesNotMatch(read('m/'+slug+'.html'),/g\/chiang-may\.html/);
  }
  for(const k of Object.keys(citySamples)) {
    assert.match(read('sitemap.xml'),new RegExp('/g/'+k+'\\.html'));
    assert.match(read('g/'+k+'.html'),new RegExp('/g/'+k+'\\.html'));
  }
});
test('deleted RUTUBE links are absent, alternate buttons/players preserve the episode and timestamp',()=>{
  const bad=new RegExp(Object.keys(badVideos).join('|'));
  for(const p of places){
    assert.doesNotMatch(JSON.stringify(p),bad,p.якорь);
    assert.deepEqual(correctCatalogue(structuredClone(p)),p);
  }
  for(const file of pages)assert.doesNotMatch(read(file),bad,file);
  const part1=read('v/'+partOne+'.html'),part3=read('v/spoQhPqnJ0Y.html');
  assert(!part1.includes(wrongBeer));assert(part3.includes(wrongBeer));
  assert.match(part1,/youtu\.be\/3FudmedeqIQ\?t=0/);
  assert.match(part1,/vkvideo\.ru\/video-226932358_456239025/);
  const editorial=bySlug.get('seven-eleven').видео;
  assert.equal(editorial.find(v=>v.id==='spoQhPqnJ0Y').rutube,wrongBeer);
  const first=editorial.find(v=>v.id===partOne);
  const player=read('m/seven-eleven.html').match(/class="player" data-src="([^"]+)"/)?.[1];
  assert(player && !player.includes(wrongBeer));
  assert(first.rutube ? player.includes(first.rutube) : player.includes(partOne+'?start=0'));
  assert.match(read('v/TiaBMm2OJpo.html'),/0094f5ad9dc209b243c0c02e42324a2d/);
  assert.match(read('m/ban-phe-pier.html'),/на материке/);
});

test('verified landmarks use their real coordinates without promising vehicle access',()=>{
  const latest={
    'karamelnye-gory':[40.876914,49.1975123,'baku'],
    'plyazh-ao-pakarang':[12.5250375,101.4452344,'rayong'],
    'pirs-tavaen-ko-lan':[12.9274895,100.7750083,'pattayya'],
    'kafe-amazon':[12.6831925,101.1161421,'rayong'],
    'win-wonders':[10.338,103.85449,'fukuok']
  };
  for(const [slug,[lat,lon,city]] of Object.entries(latest)){
    const row=bySlug.get(slug),page=read('m/'+slug+'.html');
    assert.deepEqual([row.lat,row.lng],[lat,lon]);
    assert.equal(row.геопроверка.access,'map');
    assert.doesNotMatch(page,/maps\/dir|rtext=|data-copy-taxi/);
    const geo=JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]).geo;
    assert.deepEqual([geo.latitude,geo.longitude],[lat,lon]);
    assert(read('g/'+city+'.html').includes(JSON.stringify([lat,lon,row.название,slug])));
  }
  assert.equal(bySlug.get('kafe-amazon').город,'Районг');
  assert.doesNotMatch(read('g/pattayya.html'),/kafe-amazon\.html|,"kafe-amazon"/);
  assert.match(read('m/kafe-amazon.html'),/href="\.\.\/g\/rayong\.html"/);
  assert.match(read('m/kafe-dunin.html'),/Китайского рынка в Уссурийске/);
  assert.doesNotMatch(read('m/kafe-dunin.html'),/на рынке во Владивостоке/);
  assert.match(bySlug.get('win-wonders').отзыв,/гондоле катались уже в Grand World/);
});

test('reviewed unidentified places retain a card, without a false destination',()=>{
  for(const slug of ['otel-bonvayazh','arenda-baykov-somlen','minimarket-bkxi','seven','pitstseriya']){
    assert.equal(bySlug.get(slug).lat,null);
    assert.equal(bySlug.get(slug).геопроверка.unlocated,true);
    assert.doesNotMatch(read('m/'+slug+'.html'),/maps\/dir|rtext=|data-copy-taxi/);
  }
  const cafe=bySlug.get('kafeshka-laeng');
  assert.deepEqual([cafe.lat,cafe.lng],[12.577574,101.453522]);
  assert.equal(cafe.геопроверка.access,'map');
  assert(!cafe.геопроверка.unlocated);
  assert.doesNotMatch(read('m/kafeshka-laeng.html'),/maps\/dir|rtext=|data-copy-taxi/);
  assert.match(read('m/kafeshka-laeng.html'),/data-src="[^"]+t=3964/);
  assert.match(read('g/gabala.html'),/href="absheron.html"/);
  assert.doesNotMatch(read('sitemap.xml'),/g\/gabala.html/);
  assert.match(read('m/hardalan.html'),/href="\.\.\/g\/absheron.html"/);
  assert.deepEqual([bySlug.get('hardalan').lat,bySlug.get('hardalan').lng],[bySlug.get('rozovoe-ozero-masazyr').lat,bySlug.get('rozovoe-ozero-masazyr').lng]);
  assert.match(read('m/obzornaya-ploschadka-the-pek.html'),/демонтаж/);
  assert.doesNotMatch(read('m/obzornaya-ploschadka-the-pek.html'),/maps\/dir|rtext=|data-copy-taxi/);
});
