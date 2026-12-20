'use strict';
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const geo=require('./atlas-geodata.cjs');
const ui=require('../atlas-ui.js');

const p0={якорь:'candidate',название:'Fixture shop',тип:'магазин',страна:'Таиланд',город:'Паттайя',гор:'Паттайя',
  lat:null,lng:null,точность:'нет',примерно:true,отзыв:'Review, pictures and labels are intentionally not changed.',
  кадр:1,карта:'https://maps.google.com/?q=historical+hint',цены:[{товар:'чай',стоимость:'70 бат'}],
  видео:[{id:'abcdefghijk',сек:42,название:'Fixture video',дата:'2026-01-02'}]};
const other={...p0,якорь:'canonical',название:'Existing mapped shop',lat:12.95,lng:100.9,точность:'точно',примерно:false,адрес:'Existing address'};
const fixtureCity={имя:'Паттайя',страна:'Таиланд',слаг:'pattayya'};
const publish=(rows)=>'<html>\n<script type="application/json" id="data">[\n'+rows.map(p=>JSON.stringify(p,null,1)).join(',\n')+
  '\n]</script>\n<script>\nconst CITIES = '+JSON.stringify([fixtureCity])+';\n</script></html>\n';
const show='<!doctype html><html><head><title>Fixture shop</title><link rel="canonical" href="https://fixture-geosource.org/m/candidate.html">'+
  '<script type="application/ld+json">{"@type":"TouristAttraction","name":"Fixture shop","address":{"@type":"PostalAddress","addressCountry":"Thaïland"}}</script></head>'+
  '<body><main><h1>Fixture shop</h1><p>Fixture <img src="../k/candidate.jpg" alt="Published frame"></p><div class="card"><h2>Цены из обзоров</h2><ul><li>чай — 70 бат</li></ul></div>'+
  '<div class="card"><h2>Смотреть в наших роликах</h2><a href="https://youtu.be/abcdefghijk?t=42">Видео</a></div></main></body></html>';
const pins='<html><script>var t=[[12.95, 100.9, "Existing mapped shop", "canonical"]],m=L.map("gmap");</script></html>\n';
const fake={slug:'candidate',lat:12.94,lon:100.88,address:'Fictional test address',
  sourceUrls:['https://fixture-geosource.org/public-venue'],verificationNote:'Synthetic test evidence for the fixture only, not a real Atlas geocode.'};

test('fixed source order and 0-based slices remain reproducible',()=>{
  const area={...p0,якорь:'city-area',тип:'города и районы'};
  const rows=geo.candidates(geo.indexData(publish([other,p0,area])));
  assert.deepEqual(rows.map(x=>[x.index,x.dIndex,x.slug,x.areaNotExact]),[[0,1,'candidate',false],[1,2,'city-area',true]]);
  assert.equal(rows[0].videos[0].seconds,42);
});
test('verified update changes only geodata for an unresolved slug, leaves original place URLs and published fields',()=>{
  const before=publish([p0,other]);
  const plan=geo.inputPlan(before,[fake]);
  assert.deepEqual(plan.before,{total:2,missing:1,exact:1});
  assert.deepEqual(plan.after,{total:2,missing:0,exact:2});
  const after=geo.indexData(plan.index).records.map(r=>r.value);
  const immutable=['якорь','название','страна','город','гор','отзыв','кадр','карта','цены','видео'];
  for(const key of immutable)assert.deepEqual(after[0][key],p0[key],key);
  assert.deepEqual(after[1],other);
  assert(plan.index.includes(JSON.stringify(other,null,1))); // byte-preserved unrelated record
  assert(ui.exactPoint(after[0]));
  assert.deepEqual([after[0].lat,after[0].lng,after[0].адрес],[fake.lat,fake.lon,fake.address]);
  assert.deepEqual(geo.inputPlan(plan.index,[fake]).skipped,['candidate']);
  assert.throws(()=>geo.inputPlan(plan.index,[{...fake,lon:100.87}]),/never overwrites/);
});
test('malformed, unsupported, or implausible evidence rejects the whole batch',()=>{
  const base=publish([p0,other]);
  for(const [item, error] of [
    [{...fake,slug:'does-not-exist'},/Unknown/],
    [{...fake,lat:'12.94'},/Invalid numeric/],
    [{...fake,lat:40,lon:50},/outside the stated country/],
    [{...fake,sourceUrls:['https://google.com/maps/search/?query=shop']},/search result URL alone/],
    [{...fake,sourceUrls:['https://fixture-geosource.org/map?token=redacted']},/without credentials/],
    [{...fake,sourceUrls:['https://127.0.0.1/map']},/without credentials/],
    [{...fake,verificationNote:'Maybe'},/Invalid verification note/]
  ])assert.throws(()=>geo.inputPlan(base,[item]),error);
  assert.throws(()=>geo.inputPlan(base,[fake,fake]),/duplicate canonical slug/);
  assert.throws(()=>geo.inputPlan(publish([{...p0,тип:'города и районы'},other]),[fake]),/not an exact route destination/);
});
test('a same-location duplicate needs explicit and accurate sameVenueAs evidence, and keeps both records',()=>{
  const base=publish([p0,other]);
  const overlap={...fake,lat:other.lat,lon:other.lng};
  assert.throws(()=>geo.inputPlan(base,[overlap]),/Same pin/);
  assert.throws(()=>geo.inputPlan(base,[{...overlap,verificationNote:fake.verificationNote+' sameVenueAs:wrong-slug'}]),/must point to a confirmed card/);
  const approved={...overlap,verificationNote:fake.verificationNote+' sameVenueAs:canonical'};
  const {index}=geo.inputPlan(base,[approved]);
  assert.deepEqual(geo.indexData(index).records.map(r=>r.value.якорь),['candidate','canonical']);
  assert.throws(()=>geo.inputPlan(base,[{...fake,verificationNote:approved.verificationNote}]),/at this exact pin/);
  const notYetMapped={...other,lat:null,lng:null,точность:'нет',примерно:true};
  const canonical={...overlap,slug:'canonical',address:notYetMapped.адрес};
  const joint=publish([p0,notYetMapped]);
  assert.deepEqual(geo.inputPlan(joint,[approved,canonical]).after,{total:2,missing:0,exact:2});
  assert.equal(geo.inputPlan(joint,[approved,canonical]).index,geo.inputPlan(joint,[canonical,approved]).index);
  assert.throws(()=>geo.inputPlan(joint,[overlap,canonical]),/Same pin/);
});
test('published standalone markup and a city layer get the exact pin without deleting other links or photos',()=>{
  const base=publish([p0,other]);
  const updated=geo.inputPlan(base,[fake]).planned[0].updated;
  const html=geo.placeHtml(show,updated);
  for(const evidence of ['<title>Fixture shop</title>','../k/candidate.jpg','70 бат','abcdefghijk?t=42',
    'Fictional test address','destination=12.94,100.88','../#candidate','"latitude":12.94','"longitude":100.88',
    '"addressCountry":"Thaïland"',fake.sourceUrls[0]])assert(html.includes(evidence),evidence);
  assert.equal(geo.placeHtml(html,updated),html);
  const city=geo.cityHtml(pins,[updated],fixtureCity);
  assert(city.includes('[12.94,100.88,"Fixture shop","candidate"]'));
  assert(city.includes('[12.95,100.9,"Existing mapped shop","canonical"]'));
  assert.equal(geo.cityHtml(city,[updated],fixtureCity),city);
});
test('dry planning does not write, controlled fixture apply updates precisely the three expected files',()=>{
  const temp=fs.realpathSync(os.tmpdir()), dir=fs.mkdtempSync(path.join(temp,'atlas-geodata-unit-'));
  const root=fs.realpathSync(dir);
  const entry=path.join(root,'index.html');
  try {
    fs.mkdirSync(path.join(root,'m'));fs.mkdirSync(path.join(root,'g'));
    const before=publish([p0,other]);
    fs.writeFileSync(entry,before);fs.writeFileSync(path.join(root,'m/candidate.html'),show);
    fs.writeFileSync(path.join(root,'g/pattayya.html'),pins);
    const plan=geo.planFiles([fake],root);
    assert.deepEqual(plan.files.map(f=>f.file),['index.html','m/candidate.html','g/pattayya.html']);
    assert.equal(fs.readFileSync(entry,'utf8'),before);
    geo.writeFiles(plan.files);
    assert.equal(geo.planFiles([fake],root).files.length,0);
    assert.notEqual(fs.readFileSync(entry,'utf8'),before);
  } finally {
    if(path.dirname(root)===temp&&path.basename(root).startsWith('atlas-geodata-unit-'))fs.rmSync(root,{recursive:true,force:true});
  }
});

test('reviewed text replaces the misleading label idempotently; original review is retained, not used as current description',()=>{
  const entry={...fake,displayName:'Fixture shop Confirmed',displayNote:'The reviewed source confirms the venue in Pattaya, not the historical location text.'};
  const {planned,index}=geo.inputPlan(publish([p0,other]),[entry]);
  const p=planned[0].updated;
  assert.equal(p.название,entry.displayName);
  assert(p.псевдонимы.includes(p0.название));
  assert.equal(p.отзыв,p0.отзыв);
  assert(!Object.hasOwn(p.геопроверка,'verificationNote'));
  assert.deepEqual(geo.inputPlan(index,[entry]).skipped,[p0.якорь]);
  const old=show.replace('<head>','<head><meta name="description" content="old assertion">')
    .replace('<div class="card"><h2>Цены из обзоров</h2>','<div class="card"><h2>Наш отзыв</h2><p>Unchanged old text.</p></div><div class="card"><h2>Цены из обзоров</h2>');
  const updated=geo.placeHtml(old,p);
  assert(updated.includes('<h1>Fixture shop Confirmed</h1>'));
  assert(updated.includes('<meta name="description" content="'+entry.displayNote+'">'));
  assert(updated.includes('<details><summary>Исходное описание (до сверки)</summary><p>Unchanged old text.</p></details>'));
  assert.equal(geo.placeHtml(updated,p),updated);
  const oldList='<li><a href="../m/candidate.html">Fixture shop</a> <span class="muted">— с 0:00, Паттайя</span></li>';
  const renamed=geo.reviewedLinks(oldList,[p]);
  assert(renamed.includes('Fixture shop Confirmed'));
  assert(renamed.includes('— ссылка с начала ролика, Паттайя'));
  assert.equal(geo.reviewedLinks(renamed,[p]),renamed);
});
test('historical geodata retains a known map point but opts out of precise navigation, taxis and clipboard',()=>{
  const {planned}=geo.inputPlan(publish([p0,other]),[{...fake,historical:true}]);
  const p=planned[0].updated, html=geo.placeHtml(show,p);
  assert(ui.exactPoint(p));
  assert(ui.historicalPoint(p));
  assert(!ui.routePoint(p));
  assert(html.includes('Архивная точка'));
  assert(html.includes('href="../#candidate"'));
  for(const action of ['rtext=','destination=','Для такси','data-atlas-copy','appmetrica.yandex.com/route'])assert(!html.includes(action),action);
  assert(geo.cityHtml(pins,[p],fixtureCity).includes('Fixture shop · архив'));
  assert.throws(()=>geo.inputPlan(publish([p0,other]),[{...fake,lat:other.lat,lon:other.lng,historical:true,verificationNote:fake.verificationNote+' sameVenueAs:canonical'}]),/conflicting historical/);
});
