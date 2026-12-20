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

test('only approved relocations update verified city and country labels, and remove old static city membership',()=>{
  const root=path.join(__dirname,'..'), entrypoint=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const catalogue=geo.indexData(entrypoint);
  const expected={'vts-restoran':'Новосибирск','kafe-tayskoy-kuhni':'Новосибирск','kitaygorod':'Владивосток'};
  const verified=catalogue.records.map(r=>r.value).filter(p=>expected[p.якорь]&&p.геопроверка?.geography);
  if(verified.length){
    for(const p of verified){
      assert.equal(p.страна,'Россия'); assert.equal(p.город,expected[p.якорь]);
      const html=fs.readFileSync(path.join(root,'m',p.якорь+'.html'),'utf8');
      assert(html.match(/<title>(.*?)<\/title>/)?.[1].includes(p.город+', Россия'));
      assert(html.includes('Исходное описание (до сверки)'));
      if(p.якорь==='kitaygorod'){assert(ui.historicalPoint(p));assert(!/rtext=|destination=|data-atlas-copy/.test(html));}
    }
    if(verified.some(p=>p.якорь==='vts-restoran'))assert(!fs.readFileSync(path.join(root,'g/pattayya.html'),'utf8').includes('m/vts-restoran.html'));
    if(verified.some(p=>p.якорь==='kitaygorod'))assert(fs.readFileSync(path.join(root,'g/vladivostok.html'),'utf8').includes('m/kitaygorod.html'));
    return;
  }
  const arrivals=[
    {...fake,slug:'vts-restoran',lat:54.983781,lon:82.895951,address:'Synthetic Novosibirsk fixture',displayName:'VietFood Bumbum',
     displayNote:'Confirmed from the video in Novosibirsk, not Pattaya.',geography:{country:'Россия',city:'Новосибирск'},
     verificationNote:fake.verificationNote+' sameVenueAs:kafe-tayskoy-kuhni'},
    {...fake,slug:'kafe-tayskoy-kuhni',lat:54.983781,lon:82.895951,address:'Synthetic Novosibirsk fixture',displayName:'VietFood Bumbum',
     displayNote:'Confirmed from the video in Novosibirsk.',geography:{country:'Россия',city:'Новосибирск'}},
    {...fake,slug:'kitaygorod',lat:43.11555,lon:131.88888,address:'Synthetic Vladivostok archive fixture',displayName:'Китайгород',
     displayNote:'Исторический рынок во Владивостоке по исходному выпуску.',geography:{country:'Россия',city:'Владивосток'},historical:true}
  ];
  const plan=geo.planFiles(arrivals);
  assert.equal(plan.before.missing-plan.after.missing,3);
  const old=geo.indexData(entrypoint), final=geo.indexData(plan.index);
  assert.deepEqual(final.records.map(p=>p.value.якорь),old.records.map(p=>p.value.якорь));
  const readFile=file=>plan.files.find(f=>f.file===file);
  const unchangedPlace=old.records.find(p=>p.value.якорь==='vts-restoran').value;
  const reviewedPlace=final.records.find(p=>p.value.якорь==='vts-restoran').value;
  assert.equal(reviewedPlace.страна,'Россия');
  assert.equal(reviewedPlace.город,'Новосибирск');
  assert.equal(reviewedPlace.en,'VietFood Bumbum, Novosibirsk');
  assert.equal(reviewedPlace.отзыв,unchangedPlace.отзыв);
  assert.deepEqual(reviewedPlace.видео,unchangedPlace.видео);
  assert.match(readFile('m/vts-restoran.html').after,/<title>VietFood Bumbum — Новосибирск, Россия/);
  assert.match(readFile('m/vts-restoran.html').after,/<div class="crumbs">[^<]*<a href="[^"]+">[^<]*<\/a> · Новосибирск, Россия/);
  assert.match(readFile('v/W9rSQRpMs4Q.html').after,/vts-restoran\.html">VietFood Bumbum<\/a> <span class="muted">— с 13:46, Новосибирск<\/span>/);
  assert.match(readFile('v/3_cAZuRPkp8.html').after,/kitaygorod\.html">Китайгород<\/a> <span class="muted">— с 2:05, Владивосток<\/span>/);
  assert(!readFile('g/pattayya.html').after.includes('m/vts-restoran.html'));
  assert(readFile('g/vladivostok.html').after.includes('m/kitaygorod.html'));
  assert.equal(final.cities.find(c=>c.слаг==='pattayya').n,old.cities.find(c=>c.слаг==='pattayya').n-1);
  assert.equal(final.cities.find(c=>c.слаг==='vladivostok').n,old.cities.find(c=>c.слаг==='vladivostok').n+1);
  assert(!readFile('m/kitaygorod.html').after.includes('rtext='));
  assert(!readFile('m/kitaygorod.html').after.includes('destination='));
  for(const name of ['pattayya','vladivostok']){
    const c=final.cities.find(v=>v.слаг===name), s=readFile('g/'+name+'.html').after;
    assert.equal(geo.cityHtml(s,final.records.map(p=>p.value),c),s);
  }
  assert.throws(()=>geo.inputPlan(entrypoint,[{...arrivals[2],historical:false}]),/historical:true/);
  assert.throws(()=>geo.inputPlan(entrypoint,[{...arrivals[0],geography:{country:'Россия',city:'Москва'}}]),/not approved/);
});
test('existing Yai Mak only moves in a joint opt-in with Kikey; separate landmark and unapproved alias untouched',()=>{
  const root=path.join(__dirname,'..'), entry=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const current=geo.indexData(entry).records.map(r=>r.value), currentYai=current.find(p=>p.якорь==='rynok-yay-mak');
  if(currentYai?.геопроверка?.correctionId){
    const kikey=current.find(p=>p.якорь==='rynok-u-mayaka'), landmark=current.find(p=>p.якорь==='mayak-v-dzhomtene');
    assert.deepEqual([currentYai.lat,currentYai.lng],[12.8834808,100.8803895]);
    assert.deepEqual([kikey.lat,kikey.lng],[12.883314,100.8804259]);
    assert.deepEqual([landmark.lat,landmark.lng],[12.883649,100.88056]);
    const alias=current.find(p=>p.якорь==='mayak');
    if(ui.hasPoint(alias)){
      assert.equal(alias.геопроверка?.sameVenueAs,'rynok-yay-mak');
      assert.deepEqual([alias.lat,alias.lng],[currentYai.lat,currentYai.lng]);
    }
    const html=slug=>fs.readFileSync(path.join(root,'m',slug+'.html'),'utf8');
    assert.match(html('rynok-yay-mak'),/destination=12\.8834808,100\.8803895/);
    assert.match(html('rynok-u-mayaka'),/destination=12\.883314,100\.8804259/);
    assert(html('rynok-yay-mak').includes('rynok-u-mayaka.html'));
    return;
  }
  const row={...fake,slug:'rynok-u-mayaka',lat:12.883314,lon:100.8804259,address:'Synthetic Kikey fixture',
    displayName:'Kikey Plaza Night Market',displayNote:'Один из отдельных рынков в исходном видео.'};
  assert.throws(()=>geo.inputPlan(entry,[row]),/Same pin/);
  assert.throws(()=>geo.inputPlan(entry,[{...row,slug:'mayak'}],{moveYaiMak:true}),/requires an approved Kikey Plaza canonical row/);
  const plan=geo.planFiles([row],path.join(__dirname,'..'),{moveYaiMak:true});
  assert.equal(plan.planned.length,1);
  assert.deepEqual(plan.corrected.map(x=>x.updated.якорь),['rynok-yay-mak']);
  assert.equal(plan.after.missing,plan.before.missing-1);
  const old=geo.indexData(entry), final=geo.indexData(plan.index);
  for(const slug of ['mayak','mayak-v-dzhomtene','chiang-mai-elephant-village']){
    assert.deepEqual(final.records.find(x=>x.value.якорь===slug).value,old.records.find(x=>x.value.якорь===slug).value);
  }
  const exact=slug=>final.records.find(x=>x.value.якорь===slug).value;
  assert.deepEqual([exact('rynok-yay-mak').lat,exact('rynok-yay-mak').lng],[12.8834808,100.8803895]);
  assert.deepEqual([exact('rynok-u-mayaka').lat,exact('rynok-u-mayaka').lng],[12.883314,100.8804259]);
  const m=slug=>plan.files.find(f=>f.file==='m/'+slug+'.html').after;
  assert.match(m('rynok-yay-mak'),/destination=12\.8834808,100\.8803895/);
  assert.match(m('rynok-u-mayaka'),/destination=12\.883314,100\.8804259/);
  assert(m('rynok-yay-mak').includes('rynok-u-mayaka.html'));
  assert(plan.files.some(f=>f.file==='m/kafe-minsk.html'));
  assert.deepEqual(geo.inputPlan(plan.index,[row],{moveYaiMak:true}).skipped,['rynok-u-mayaka']);
});
