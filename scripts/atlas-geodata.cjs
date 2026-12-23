/* Atlas: exact coordinates only from a reviewed list of public places. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const {randomUUID} = require('node:crypto');
const {hasPoint, exactPoint, historicalPoint} = require('../atlas-ui.js');
const root = path.join(__dirname, '..');
const sourceKeys = ['slug','lat','lon','address','sourceUrls','verificationNote'];
const optionalKeys = ['displayName','displayNote','historical','geography','access'];
const geographyCorrections = {
  'natsionalnyy-park-tailanda': {fromCountry:'Таиланд',fromCity:'Паттайя',country:'Таиланд',city:'Районг',region:'Районг',english:'Laem Toei viewpoint, Koh Samet'},
  hardalan: {fromCountry:'Азербайджан',fromCity:'Габала',country:'Азербайджан',city:'Абшерон',region:'Баку и Абшерон',english:'Salt at Lake Masazir'},
  'kafe-amazon': {fromCountry:'Таиланд',fromCity:'Паттайя',country:'Таиланд',city:'Районг',region:'Районг',english:'Café Amazon, Flora Exhibition Hall, Rayong'},
  "slonove-shou-na-plyazhe": {fromCountry:"Таиланд",fromCity:"Паттайя",country:"Таиланд",city:"Ко Чанг и Ко Куд",region:"Ко Чанг, Трат",english:"Kai Bae Beach foot access, Koh Chang"},
  levadiya: {fromCountry:"Россия",fromCity:"",country:"Россия",city:"Ливадия",region:"Приморский край",english:"Livadiya, turnoff to Yuzhno-Morskoy"},
  "fruktovyy-sad": {fromCountry:"Таиланд",fromCity:"Чианг Май",country:"Таиланд",city:"Паттайя",region:"Паттайя",english:"Thai houses, Hill Tribe Village Pattaya"},
  "chiang-mai-elephant-village": {fromCountry:"Таиланд",fromCity:"Чианг Май",country:"Таиланд",city:"Паттайя",region:"Паттайя",english:"Crocodile pond, Hill Tribe Village Pattaya"},
  'fruktovaya-plantatsiya-fruit-garden': {fromCountry:'Таиланд',fromCity:'Чианг Май',country:'Таиланд',city:'Паттайя',region:'Паттайя',english:'Pumin Fruit Garden, Pattaya'},
  doshaku: {fromCountry:'Россия',fromCity:'Владивосток',country:'Россия',city:'Биробиджан',region:'Еврейская автономная область',english:'U Kolyana cafe, Kirga, R-297'},
  'kafe-seo': {fromCountry:'Таиланд',fromCity:'Паттайя',country:'Таиланд',city:'Районг',region:'Районг',english:'Krua Pak Nam Rayong Seafood'},
  'vts-restoran': {fromCountry:'Таиланд',fromCity:'Паттайя',country:'Россия',city:'Новосибирск',region:'Новосибирск',english:'VietFood Bumbum, Novosibirsk'},
  'kafe-tayskoy-kuhni': {fromCountry:'Россия',fromCity:'',country:'Россия',city:'Новосибирск',region:'Новосибирск',english:'VietFood Bumbum, Novosibirsk'},
  kitaygorod: {fromCountry:'Россия',fromCity:'Москва',country:'Россия',city:'Владивосток',region:'Приморье',historic:true},
  'rynochnyy-kompleks': {fromCountry:'Россия',fromCity:'',country:'Россия',city:'Уссурийск',region:'Приморье'},
  'kafe-mayak': {fromCountry:'Россия',fromCity:'Чита',country:'Россия',city:'Чернышевский район',region:'Забайкальский край',english:'Mayak Cafe, R-297 km 424'},
  'derevnya-dlinnosheih-zhenschin-i-slonov': {fromCountry:'Таиланд',fromCity:'Чианг Май',country:'Таиланд',city:'Паттайя',region:'Паттайя'}
};
const pass3Revisions = {
  "mangrovyy-les": {from:[12.056,102.342],to:[12.0000,102.3799],oldPrecision:"примерно (район)",oldApprox:true},
  "kafe-kiss-fud-end-drink-dzhomten": {from:[12.8985517,100.8724915],to:[12.8985517,100.8724915]},
  "zet-bay-zing": {"from":[12.8842207,100.88257019999999],"to":[12.884934035513902,100.88337033863212]},
  "ne-ukazano-zerkalnyy-shar-na-gore-khao-phra-khru": {"from":[12.920614400000002,100.8667139],"to":[13.1577478,100.9259897],"oldPrecision":"примерно (центр города)","oldApprox":true},
  "natsionalnyy-park-tailanda": {"from":[12.9236,100.8825],"to":[12.523944899722,101.44370419972],"oldPrecision":"примерно (район)","oldApprox":true},
  "plyazh-so-zvezdami": {"from":[10.372036600000001,103.9373163],"to":[10.372036600000001,103.9373163]},
  "smotrovaya-na-ko-lane": {"from":[12.917555949999997,100.77830544999999],"to":[12.9199565,100.7768511]},
  "rozovoe-ozero-masazyr": {"from":[40.50831745,49.770786],"to":[40.50831745,49.770786]},
  "hardalan": {"from":[40.9340665,47.994454100000006],"to":[40.50831745,49.770786]},
  "gora-beshbarmag": {"from":[40.9306995,49.2355999],"to":[40.95752,49.2326]},
  "ulitsa-gde-snimali-film-brilliantovaya-ruka": {"from":[40.394592499999995,49.8549596],"to":[40.364097,49.833331],"oldPrecision":"примерно (район съёмок)","oldApprox":true},
  "apteka-chikanu": {"from":[40.394592499999995,49.8549596],"to":[40.364097,49.833331],"oldPrecision":"примерно (район съёмок)","oldApprox":true},
  "metro-baku": {"from":[40.446559799999996,49.95138805],"to":[40.379243,49.829961]},
  "restoran-nargile": {"from":[40.4025653,49.87468469999999],"to":[40.504148,50.171528]},
  "restoran-veten-mardakan": {"from":[40.5044003,50.171447199999996],"to":[40.504148,50.171528]},
  "minimarket-vozle-otelya-silver-sand": {"from":[12.552339550000001,101.45601715],"to":[12.56412,101.45754]},
  "obzornaya-ploschadka-the-pek": {"from":[10.228845399999999,103.957424],"to":[10.210647,103.971015]},
  "kondo-dusit-grand-park-2": {"from":[12.889113049999999,100.87357250000001],"to":[12.8993206,100.8803183]},
  "magazin-kosmetiki-poliny-dzhomten": {"from":[12.889113049999999,100.87357250000001],"to":[12.8855921,100.8816376]},
  "smotrovaya-ploschadka-k-by-point": {"from":[12.027554550000001,102.37950269999999],"to":[12.0201185,102.292053]},
  "xiabi-beach-candy-2": {"from":[12.917555949999997,100.77830544999999],"to":[12.917484,100.786434]},
  "plyazh-makich": {"from":[12.917555949999997,100.77830544999999],"to":[12.9009432,100.7774659]},
  "karamelnye-gory": {from:[40.31416615,49.586388899999996],to:[40.876914,49.1975123]},
  "kafe-amazon": {from:[12.682766500000001,101.24890574999999],to:[12.6831925,101.1161421]},
  "plyazh-ao-pakarang": {from:[12.552339550000001,101.45601715],to:[12.5250375,101.4452344]},
  "pirs-tavaen-ko-lan": {from:[12.917555949999997,100.77830544999999],to:[12.9274895,100.7750083]},
  "win-wonders": {from:[10.228845399999999,103.957424],to:[10.338,103.85449]},
  "baza-otdyha": {from:[50.836257,88.49704505],to:[50.306172,87.612004]},
  "baza-u-mihalycha": {from:[51.388692299999995,85.9938912],to:[50.473452,87.622177]},
  "istochnik-vody": {from:[50.836257,88.49704505],to:[50.2799254,87.6818361]},
  "pirs-bali-hay": {from:[12.9228548,100.80587469999999],to:[12.9260047,100.8678184]},
  "chiang-mai-elephant-village": {from:[18.6655562,98.6361011],to:[12.87744,100.9111],oldPrecision:"по названию"},
  'kafe-taan-fud-end-drink': {from:[12.936550599999999,100.88775720000001], to:[12.936437,100.887738]},
  'fruktovaya-plantatsiya-fruit-garden': {from:[18.7942459,98.95647724999999], to:[12.8765414,100.9078805]},
  'kafe-u-kolyana': {from:[48.9058159,132.80585259999998], to:[48.905512,132.805915]},
  'c-bech': {from:[10.2899205,103.91387110000001], to:[10.03566869,104.02881481]},
  'ozero-s-lotosami-rayong': {from:[12.682766500000001,101.24890574999999], to:[12.6429633,101.5553638]},
  'nochnoy-rynok-dzhomten-s-melnitsey': {from:[12.8913718,100.87395409999999], to:[12.891451,100.873819]},
  'rynok-s-melnitsey-v-dzhomtene': {from:[12.892010200000001,100.87339370000001], to:[12.891451,100.873819]}
};
const pass3Types = {"hardalan":"озеро","apteka-chikanu":"достопримечательность","metro-baku":"метро","supermarket-king":"супермаркет","levadiya":"улица","kafka":"кафе и ресторан","metro-bangkoka":"метро","chiang-mai-elephant-village":"парк и сад","tuktuki":"отель","kafe-7-seas":"кафе и ресторан","wing-street":"пирс и паром","seni-fc":"магазин",dongdong:'ночной рынок', simsim:'отель', 'shinnyy-rynok':'рынок', suet:'улица',lenta:'рынок',ashan:'рынок', 'portugalskiy-kvartal':'причал', 'indiyskiy-rayon':'скейт-парк', sipoynt:'ночной рынок', 'grand-solaris':'отель', 'dusit-laguna':'кондо', melnitsa:'рынок', 'ozero-s-lotosami':'кофейня и десерты', pidzh:'ночной рынок'};
const reservedAccess = {"mangrovyy-les":"map","zet-bay-zing":"map","ne-ukazano-zerkalnyy-shar-na-gore-khao-phra-khru":"map","natsionalnyy-park-tailanda":"map","plyazh-so-zvezdami":"map","smotrovaya-na-ko-lane":"map","rozovoe-ozero-masazyr":"map","hardalan":"map","gora-beshbarmag":"map","ulitsa-gde-snimali-film-brilliantovaya-ruka":"map","apteka-chikanu":"map","metro-baku":"walk","restoran-nargile":"map","restoran-veten-mardakan":"map","minimarket-vozle-otelya-silver-sand":"map","kondo-dusit-grand-park-2":"map","magazin-kosmetiki-poliny-dzhomten":"map","smotrovaya-ploschadka-k-by-point":"map","xiabi-beach-candy-2":"map","plyazh-makich":"map","karamelnye-gory":"map","kafe-amazon":"map","plyazh-ao-pakarang":"map","pirs-tavaen-ko-lan":"map","win-wonders":"map","baza-otdyha":"map","baza-u-mihalycha":"map","istochnik-vody":"map","slonove-shou-na-plyazhe":"map","supermarket-king":"walk","levadiya":"map","kafka":"map","metro-bangkoka":"walk","fruktovyy-sad":"map","chiang-mai-elephant-village":"map","tuktuki":"map","kafe-7-seas":"walk","pirs-bali-hay":"walk","wing-street":"walk","seni-fc":"walk",'kafe-taan-fud-end-drink':'walk', 'kafe-s-tom-yamom':'walk', dongdong:'map', tir:'map', simsim:'map', 'restoran-romen':'walk', suet:'walk',bankomat:'map', 'portugalskiy-kvartal':'map', 'indiyskiy-rayon':'walk', sipoynt:'walk', 'dusit-laguna':'map', 'pitstseriya-na-kitayskom-rynke':'walk', 'shokoladnyy-fontan':'walk', lenta:'walk', ashan:'walk', 'ozero-lotosov':'walk', 'ulitsa-turisticheskaya':'walk', 'marsovye-gory':'map', konda:'map'};
const pairEquals=(lat,lng,pair)=>lat===pair[0]&&lng===pair[1];
function isPass3Revision(row,p) {
  const fix=Object.hasOwn(pass3Revisions,row?.slug)&&pass3Revisions[row.slug];
  return !!fix&&p?.якорь===row.slug&&!p.геопроверка&&(exactPoint(p)||(fix.oldPrecision&&hasPoint(p)&&Boolean(p.примерно)===Boolean(fix.oldApprox)&&p.точность===fix.oldPrecision))&&
    pairEquals(p.lat,p.lng,fix.from)&&pairEquals(row.lat,row.lon,fix.to);
}
const marketCorrection={
  slug:'rynok-yay-mak', next:{lat:12.8834808,lng:100.8803895},
  before:{lat:12.883313999999997,lng:100.88042589999999},
  freedFor:'rynok-u-mayaka', id:'yai-mak-kikey-entrance-separation',
  sources:[
    'https://maps.app.goo.gl/ioUtxnNQE4YREQQf8',
    'https://goo.gl/maps/iyTqezv5TZ4XX7xT6',
    'https://pattayalife.net/archives/58192',
    'https://thailandnavigator.com/directory/yai-mak-market'
  ],
  neighbors:['chulee-restaurant','grand-jomtien-palace','kafe-krokodil','kafe-minsk','massazh-nai-massazh-2','nana-12-massage','zet-bay-zing']
};
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const json = v => JSON.stringify(v).replace(/</g,'\\u003c');
const where = '<div class="card"><h2>Где это</h2>';
const deferred = '<style>[data-atlas-copy][hidden]{display:none}</style><script src="../atlas-ui.js" defer></script>';
const approxArea = p => p.тип === 'города и районы';
const countryBounds = {
  Таиланд: p => p.lat>=5 && p.lat<=22 && p.lon>=96 && p.lon<=107,
  Вьетнам: p => p.lat>=7 && p.lat<=24 && p.lon>=101 && p.lon<=116,
  Китай: p => p.lat>=15 && p.lat<=55 && p.lon>=72 && p.lon<=138,
  Азербайджан: p => p.lat>=38 && p.lat<=42 && p.lon>=44 && p.lon<=52,
  Россия: p => p.lat>=40 && p.lat<=83 && (p.lon>=18 || p.lon<=-164)
}; // loose gross-error checks; a box hit is not evidence that a pin is correct.

function arrayRecords(text) {
  const values = JSON.parse(text);
  if (!Array.isArray(values)) throw Error('Expected catalogue array');
  const spans = [];
  let depth=0, start=-1, quoted=false, escaped=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c==='"')quoted=false;continue;}
    if(c==='"'){quoted=true;continue;}
    if(c==='{'&&depth===1)start=i;
    if(c==='}'&&depth===2&&start>=0){spans.push({start,end:i+1,value:values[spans.length]});start=-1;}
    if(c==='['||c==='{')depth++;
    if(c===']'||c==='}')depth--;
  }
  if(spans.length!==values.length)throw Error('Catalogue is not an array of place records');
  return spans;
}
function indexData(html) {
  const marker=/<script type="application\/json" id="data">([\s\S]*?)<\/script>/g;
  const found=[...html.matchAll(marker)];
  if(found.length!==1)throw Error('Expected exactly one Atlas catalogue in index.html');
  const [whole,text]=found[0], start=found[0].index+whole.indexOf('>')+1;
  const records=arrayRecords(text);
  const city = html.match(/^const CITIES\s*=\s*(\[[^\r\n]*\]);/m);
  if(!city)throw Error('City map catalogue not found in index.html');
  const keys=records.map(r=>r.value.якорь);
  if(keys.some(k=>!validSlug(k)) || new Set(keys).size!==keys.length)throw Error('Invalid or duplicate catalogue slug');
  const cities = JSON.parse(city[1]);
  if(cities.some(c=>!validSlug(c.слаг)))throw Error('Invalid city slug in index.html');
  return {start,text,records,cities};
}
const validSlug = value => typeof value==='string' && /^[a-z0-9][a-z0-9-]*$/.test(value);
function summarize(d) {
  return {total:d.length,missing:d.filter(p=>!hasPoint(p)).length,exact:d.filter(exactPoint).length};
}
function candidates(catalog) {
  return catalog.records.flatMap(({value:p},dIndex)=>hasPoint(p)?[]:[{p,dIndex}]).map(({p,dIndex},index)=>({
    index,dIndex,slug:p.якорь,name:p.название,english:p.en||p.лат||'',aliases:p.псевдонимы||[],
    country:p.страна,city:p.город||'',cityIndex:p.гор||'',region:p.рег||'',locality:p.пункт||'',district:p.район||'',
    category:p.тип,areaNotExact:approxArea(p),review:p.отзыв||'',mapHint:p.карта||'',
    page:'m/'+p.якорь+'.html',frame:p.кадр?'k/'+p.якорь+'.jpg':null,
    videos:p.видео.map(v=>({id:v.id,title:v.название,date:v.дата,seconds:v.сек,rutube:v.rutube||'',vk:v.vk||''}))
  }));
}
function safeText(value,label,max,min=1) {
  if(typeof value!=='string' || value.trim().length<min || value.trim().length>max || /[\u0000-\u001f\u007f]/.test(value))throw Error('Invalid '+label);
  return value.trim();
}
function publicSource(value) {
  const display=safeText(value,'source URL',1600);
  let u;
  try { u=new URL(display); } catch (_) {throw Error('Source must be a public HTTPS URL');}
  const host=u.hostname.toLowerCase();
  if(u.protocol!=='https:'||u.port||u.username||u.password||!host.includes('.')||net.isIP(host.replace(/^\[|\]$/g,''))||/\.(local|internal|test|invalid)$/.test(host)
    || /(?:^|\.)example\.(com|org|net)$/.test(host)
    || [...u.searchParams.keys()].some(k=>/^(?:access[_-]?token|token|key|api[_-]?key|session|signature|sig|auth|password|credential|code)$/i.test(k))){
    throw Error('Source must be a public HTTPS URL without credentials');
  }
  return u.href;
}
function isGenericSearch(value){
  const u=new URL(value);
  return (/^(?:www\.)?google\.[a-z.]+$/.test(u.hostname)&&/^\/(?:search|maps\/search)\/?$/.test(u.pathname)&&!u.searchParams.has('query_place_id')&&!u.searchParams.has('place_id'))
    || (/^(?:www\.)?yandex\.[a-z.]+$/.test(u.hostname)&&/^\/(?:search|maps)\/?$/.test(u.pathname)&&u.searchParams.has('text'));
}
const cell = p => p.lat.toFixed(5)+','+p.lng.toFixed(5);
function placeGeography(p){
  return {country:p.страна,city:p.город,cityIndex:p.гор,region:p.рег,locality:p.пункт,district:p.район || ''};
}
function curatorGeography(row,p){
  if(!Object.hasOwn(row,'geography'))return null;
  const approved=geographyCorrections[p.якорь];
  const value=row.geography;
  const from=p.геопроверка?.geography?.from || placeGeography(p);
  if(!approved||!value||Array.isArray(value)||Object.keys(value).sort().join(',')!=='city,country'||
     value.country!==approved.country||value.city!==approved.city||
     from.country!==approved.fromCountry||from.city!==approved.fromCity){
    throw Error('Geography correction is not approved for this Atlas venue');
  }
  if(!row.displayNote)throw Error('A location correction needs a public reviewed displayNote');
  if(approved.historic&&row.historical!==true)throw Error('This location is historical; provide historical:true');
  return {country:approved.country,city:approved.city,region:approved.region,from};
}
function checkedMarketCorrection(catalogue,input) {
  const request=input.find(row=>row?.slug===marketCorrection.freedFor);
  if(!request ||
     typeof request.lat!=='number'||typeof request.lon!=='number'||
     Math.abs(request.lat-marketCorrection.before.lat)>1e-8||Math.abs(request.lon-marketCorrection.before.lng)>1e-8||
     /sameVenueAs:/.test(String(request.verificationNote||''))||request.historical===true){
    throw Error('The one permitted existing coordinate correction requires an approved Kikey Plaza canonical row at the separate old entrance');
  }
  const original=catalogue.records.find(x=>x.value.якорь===marketCorrection.slug);
  const old=original?.value;
  if(!old||!exactPoint(old)||old.страна!=='Таиланд'||old.гор!=='Паттайя'){
    throw Error('Existing Yai Mak state not recognized; no existing coordinate can be overwritten');
  }
  const {before,next}=marketCorrection;
  if(old.lat===next.lat&&old.lng===next.lng&&old.геопроверка?.correctionId===marketCorrection.id)return null;
  if(old.lat!==before.lat||old.lng!==before.lng||old.геопроверка?.correctionId){
    throw Error('Yai Mak no longer has the expected original pin; reconcile separately');
  }
  const conflict=catalogue.records.find(({value:p})=>p!==old&&exactPoint(p)&&cell(p)===cell(next));
  if(conflict)throw Error('Yai Mak corrected point conflicts with '+conflict.value.якорь);
  const proof={...old.геопроверка,sourceUrls:marketCorrection.sources.map(publicSource),correctionId:marketCorrection.id};
  return {original,updated:{...old,...next,геопроверка:proof}};
}

function inputPlan(html,input,{moveYaiMak=false}={}) {
  const catalogue=indexData(html);
  if(!Array.isArray(input))throw Error('Input must be an array of reviewed places');
  const current=new Map(catalogue.records.map(r=>[r.value.якорь,r]));
  const correction=moveYaiMak?checkedMarketCorrection(catalogue,input):null;
  const corrected=correction?[correction]:[];
  const revised=new Set(input.filter(row=>isPass3Revision(row,current.get(row?.slug)?.value)).map(row=>row.slug));
  const taken=new Map();
  for(const record of catalogue.records){
    const p=correction&&record===correction.original?correction.updated:record.value;
    if(!exactPoint(p)||revised.has(p.якорь))continue;
    const k=cell(p);
    if(!taken.has(k))taken.set(k,[]);
    taken.get(k).push(p.якорь);
  }
  const seen=new Set(), planned=[], skipped=[], issues=[];
  for(const row of input){
    const tag=validSlug(row?.slug)?row.slug:'[invalid slug]';
    try {
      if(!row||Array.isArray(row)||typeof row!=='object'||sourceKeys.some(k=>!Object.hasOwn(row,k))||Object.keys(row).some(k=>!sourceKeys.includes(k)&&!optionalKeys.includes(k)))throw Error('Required: '+sourceKeys.join(', ')+'; optional: '+optionalKeys.join(', '));
      if(!validSlug(row.slug)||seen.has(row.slug)||!current.has(row.slug))throw Error('Unknown or duplicate canonical slug');
      seen.add(row.slug);
      const original=current.get(row.slug), p=original.value;
      if(approxArea(p)&&!(Object.hasOwn(pass3Types,row.slug)&&row.displayName&&row.displayNote))throw Error('A city/district is an area, not an exact route destination');
      const geography=curatorGeography(row,p);
      if(!Number.isFinite(row.lat)||!Number.isFinite(row.lon)||Math.abs(row.lat)>90||Math.abs(row.lon)>180||(!row.lat&&!row.lon))throw Error('Invalid numeric latitude/longitude');
      const country=geography?.country||p.страна;
      if(countryBounds[country]&&!countryBounds[country](row))throw Error('Coordinate is far outside the stated country; verify values');
      const address=safeText(row.address,'public address',300,4);
      const verificationNote=safeText(row.verificationNote,'verification note linking the Atlas record to this venue',1000,18);
      if(!Array.isArray(row.sourceUrls)||!row.sourceUrls.length||row.sourceUrls.length>12)throw Error('Supply public source URL(s) identifying the exact venue');
      const sourceUrls=[...new Set(row.sourceUrls.map(publicSource))];
      if(row.historical&&sourceUrls.some(source=>{
        const u=new URL(source);
        return /\/(?:maps\/dir|directions|route)(?:\/|$)/i.test(u.pathname)||['rtext','destination','daddr','end-lat','end-lon'].some(k=>u.searchParams.has(k));
      }))throw Error('An archived place must cite evidence without a direct routing URL');
      if(sourceUrls.every(isGenericSearch))throw Error('A search result URL alone is not evidence of this exact venue');
      const displayName=Object.hasOwn(row,'displayName')?safeText(row.displayName,'reviewed display name',150,3):null;
      const displayNote=Object.hasOwn(row,'displayNote')?safeText(row.displayNote,'reviewed display note',500,12):null;
      if(displayName&&!displayNote)throw Error('A corrected label needs a reviewed displayNote explaining the correction');
      if(Object.hasOwn(row,'historical')&&typeof row.historical!=='boolean')throw Error('historical must be boolean');
      const originalName=p.геопроверка?.originalName||p.название;
      if(/(?:[A-Za-z]:[\\/]|file:\/\/|sandbox:|\/(?:tmp|mnt)\/)/i.test([displayName,displayNote].join(' ')))throw Error('Public display text must not contain local file paths');
      const sameVenue=[...verificationNote.matchAll(/\bsameVenueAs:([a-z0-9][a-z0-9-]*)\b/g)].map(m=>m[1]);
      if(sameVenue.length>1)throw Error('Use one canonical slug with sameVenueAs');
      const access=Object.hasOwn(row,'access')?row.access:null;
      if(Object.hasOwn(row,'access')&&(!access||!Object.hasOwn(reservedAccess,row.slug)||access!==reservedAccess[row.slug]||!displayNote||row.historical))throw Error('Unapproved access mode');
      const proof={sourceUrls,...(access?{access}:{}),...(sameVenue.length?{sameVenueAs:sameVenue[0]}:{}),...(displayName?{displayName,originalName}:{}),...(displayNote?{displayNote}:{}),...(row.historical?{historical:true}:{}),...(geography?{geography}:{})};
      if(hasPoint(p)){
        if(exactPoint(p)&&p.lat===row.lat&&p.lng===row.lon&&p.адрес===address&&JSON.stringify(p.геопроверка)===JSON.stringify(proof)){
          skipped.push(row.slug); continue;
        }
        if(!revised.has(row.slug)||!displayNote||!displayName)throw Error('A coordinate already exists; this importer never overwrites it outside explicitly reviewed corrections');
      }
      if(p.адрес&&p.адрес!==address)throw Error('An existing address differs; reconcile before import');
      const updated={...p,lat:row.lat,lng:row.lon,примерно:false,точность:'точно',адрес:address,геопроверка:proof};
      if(Object.hasOwn(pass3Types,row.slug))updated.тип=pass3Types[row.slug];
      if(revised.has(row.slug)||Object.hasOwn(pass3Types,row.slug)||geography)updated.карта='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(row.lat+','+row.lon);
      if(displayName){
        updated.название=displayName;
        if(originalName!==displayName)updated.псевдонимы=[...new Set([...(p.псевдонимы||[]),originalName])];
      }
      if(geography){
        const {country,city,region}=geography;
        Object.assign(updated,{страна:country,город:city,гор:city,рег:region,пункт:city,район:''});
        if(geographyCorrections[row.slug].english)updated.en=geographyCorrections[row.slug].english;
      }
      planned.push({original,updated,sameVenue:sameVenue[0]||null});
    } catch (e) { issues.push(tag+': '+e.message); }
  }
  const byCell=new Map();
  for(const entry of planned){
    const k=cell(entry.updated);
    if(!byCell.has(k))byCell.set(k,[]);
    byCell.get(k).push(entry);
  }
  for(const [k,cluster] of byCell){
    const existing=taken.get(k)||[], primary=cluster.filter(x=>!x.sameVenue);
    if((existing.length && primary.length)||primary.length>1){
      issues.push('Same pin as '+[...existing,...primary.map(x=>x.updated.якорь)].join(', ')+
        '; use sameVenueAs:<slug> only if the public venue is really the same');
    }
    const canonical=new Set([...existing,...primary.map(x=>x.updated.якорь)]);
    for(const entry of cluster)if(entry.sameVenue){
      if(!canonical.has(entry.sameVenue)){
        issues.push(entry.updated.якорь+': sameVenueAs must point to a confirmed card at this exact pin (already mapped or a canonical row in this batch)');
      }else{
        const original=primary.find(x=>x.updated.якорь===entry.sameVenue)?.updated||current.get(entry.sameVenue).value;
        if(historicalPoint(entry.updated)!==historicalPoint(original))issues.push(entry.updated.якорь+': same venue has conflicting historical route status; resolve before importing');
      }
    }
  }
  if(issues.length)throw Error('Batch rejected; no files written:\n'+issues.join('\n'));
  let data=catalogue.text;
  for(const {original,updated} of [...planned,...corrected].sort((a,b)=>b.original.start-a.original.start)){
    data=data.slice(0,original.start)+json(updated)+data.slice(original.end);
  }
  let refreshed=html.slice(0,catalogue.start)+data+html.slice(catalogue.start+catalogue.text.length);
  if(planned.some(x=>x.updated.геопроверка.geography)){
    const changedPlaces=JSON.parse(data);
    const cities=catalogue.cities.map(city=>({...city,n:changedPlaces.filter(p=>cityHas(p,city)).length}));
    refreshed=refreshed.replace(/^const CITIES\s*=\s*(\[[^\r\n]*\]);/m,()=> 'const CITIES = '+json(cities)+';');
  }
  const before=summarize(catalogue.records.map(r=>r.value));
  const after=summarize(indexData(refreshed).records.map(r=>r.value));
  const newlyMapped=planned.filter(x=>!hasPoint(x.original.value)).length;
  const newlyExact=planned.filter(x=>!exactPoint(x.original.value)).length;
  if(before.total!==after.total||before.missing-after.missing!==newlyMapped||after.exact-before.exact!==newlyExact)throw Error('Unexpected catalogue delta; no files written');
  return {before,after,index:refreshed,planned,corrected,skipped,cities:catalogue.cities};
}

function replaceDiv(h,opening,value) {
  const start=h.indexOf(opening);
  if(start<0)return null;
  let m,depth=0;
  const tags=/<\/?div\b[^>]*>/gi;
  tags.lastIndex=start;
  while((m=tags.exec(h))){
    depth+=/^<\//.test(m[0])?-1:1;
    if(!depth)return h.slice(0,start)+(typeof value==='function'?value(h.slice(start,tags.lastIndex)):value)+h.slice(tags.lastIndex);
  }
  throw Error('Unclosed static location block');
}
const revisedLabel=(body,from,to)=>body.includes(to)?body:body.replaceAll(from,()=>to);
function reviewedGeographyHtml(h,p,cities){
  const from=p.геопроверка?.geography?.from;
  if(!from)return h;
  const old=esc([from.city,from.country].filter(Boolean).join(', '));
  const now=esc([p.город,p.страна].filter(Boolean).join(', '));
  h=h.replace(/<title>([^<]*)<\/title>/,(_,body)=>'<title>'+revisedLabel(body,old,now)+'</title>')
    .replace(/<meta (property="og:title") content="([^"]*)"([^>]*)>/g,
      (_,key,body,tail)=>'<meta '+key+' content="'+revisedLabel(body,old,now)+'"'+tail+'>')
    .replace(/<div class="crumbs">[\s\S]*?<\/div>/,crumb=>revisedLabel(crumb,old,now));
  const oldCity=cities.find(c=>c.имя===from.cityIndex&&c.страна===from.country);
  const city=cities.find(c=>cityHas(p,c));
  if(oldCity){
    const link='<p><a class="btn" href="../g/'+oldCity.слаг+'.html">Все наши места: '+esc(oldCity.имя)+' →</a></p>';
    h=h.replace(link,()=>city?'<p><a class="btn" href="../g/'+city.слаг+'.html">Все наши места: '+esc(city.имя)+' →</a></p>':'');
  }
  return h;
}
function reviewedStandalone(h,p) {
  const proof=p.геопроверка;
  if(proof.displayName){
    const from=esc(proof.originalName), to=esc(p.название);
    h=h.replace(/<title>([^<]*)<\/title>/,(_ ,body)=>'<title>'+revisedLabel(body,from,to)+'</title>')
      .replace(/<h1(?:\s[^>]*)?>[\s\S]*?<\/h1>/,()=>'<h1>'+to+'</h1>')
      .replace(/<meta (property="og:title") content="([^"]*)"([^>]*)>/g,
        (_,key,body,tail)=>'<meta '+key+' content="'+revisedLabel(body,from,to)+'"'+tail+'>');
    h=h.replace(/(alt="Кадр из ролика: )([^"]*)"/g,(_,label,body)=>label+revisedLabel(body,from,to)+'"');
  }
  if(proof.displayNote){
    const note='<p class="atlas-confirmed-note">'+esc(proof.displayNote)+'</p>';
    const heading='<div class="card"><h2>Наш отзыв</h2>';
    h=h.replace(/<meta (name="description"|property="og:description") content="[^"]*"([^>]*)>/g,
      (_,key,tail)=>'<meta '+key+' content="'+esc(proof.displayNote)+'"'+tail+'>');
    if(h.includes('<p class="atlas-confirmed-note">')){
      h=h.replace(/<p class="atlas-confirmed-note">[\s\S]*?<\/p>/,()=>note);
    }else{
      const changed=replaceDiv(h,heading,block=>'<div class="card"><h2>Уточнение места</h2>'+note+
        '<details><summary>Исходное описание (до сверки)</summary>'+block.slice(heading.length,-6)+'</details></div>');
      if(changed===null)throw Error('Cannot preserve the original review for '+p.якорь);
      h=changed;
    }
    h=h.replace(/ · место с 0:00(?= · <a\b)/g,' · ссылка с начала ролика');
  }
  return h;
}

function placeHtml(h,p,cities=[]) {
  if(!p.геопроверка)return h;
  if(!exactPoint(p)){
    if(hasPoint(p)||(!p.источник_адреса&&!p.геопроверка.unlocated))return h;
    h=reviewedGeographyHtml(reviewedStandalone(h,p),p,cities);
    return h.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/,(_,payload)=>{
      const obj=JSON.parse(payload);
      delete obj.geo;
      obj.name=p.название;
      obj.description=p.геопроверка.displayNote;
      obj.address={'@type':'PostalAddress',addressCountry:p.страна,addressLocality:p.город,addressRegion:p.рег};
      return '<script type="application/ld+json">'+json(obj)+'</script>';
    });
  }
  const ll=p.lat+','+p.lng, y=p.lng+','+p.lat;
  const sources=p.геопроверка.sourceUrls.map(url=>{
    const checked=publicSource(url);
    return '<li><a href="'+esc(checked)+'" rel="noopener">'+esc(new URL(checked).hostname.replace(/^www\./,''))+'</a></li>';
  }).join('');
  const copy='<button class="btn" type="button" data-atlas-copy="'+ll+'"'+(p.страна==='Россия'?'':' data-copy-taxi="true"')+
    ' hidden>'+(p.страна==='Россия'?'Скопировать координаты':'🚕 Для такси Grab / Bolt')+'</button><span data-copy-status role="status"></span>';
  const yTaxi=p.страна==='Россия'
    ? '<a class="btn" href="https://3.redirect.appmetrica.yandex.com/route?end-lat='+p.lat+'&amp;end-lon='+p.lng+'&amp;appmetrica_tracking_id=1178268795219780156">🚕 Такси Яндекс Go</a>' : '';
  const access=p.геопроверка.access;
  const route=access==='map'?'':access==='walk' ? '<div class="btns"><a class="btn" href="https://www.google.com/maps/dir/?api=1&amp;destination='+ll+'&amp;travelmode=walking">🧭 Пеший маршрут в Google</a></div>' : null;
  const actions=historicalPoint(p)
    ? '<p class="muted">Архивная точка из ролика. Маршрут и такси отключены.</p><div class="btns"><a class="btn" href="../#'+esc(p.якорь)+'">На карте атласа</a></div>'
    : '<div class="muted">'+ll+'</div><div class="btns">'+
      '<a class="btn" href="https://www.google.com/maps/search/?api=1&amp;query='+encodeURIComponent(ll)+'">Google Карты</a>'+
      '<a class="btn" href="https://yandex.ru/maps/?pt='+y+'&amp;z=16&amp;l=map">Яндекс Карты</a>'+
      '<a class="btn" href="https://2gis.ru/geo/'+y+'">2ГИС</a>'+
      '<a class="btn" href="../#'+esc(p.якорь)+'">На карте атласа</a></div>'+(route??('<div class="btns">'+
      '<a class="btn" href="https://yandex.ru/maps/?rtext=~'+ll+'&amp;rtt=auto">🧭 Маршрут в Яндексе</a>'+
      '<a class="btn" href="https://www.google.com/maps/dir/?api=1&amp;destination='+ll+'">🧭 Маршрут в Google</a>'+
      yTaxi+copy+'</div>'));
  const content=where+(p.адрес?'<p><b>'+esc(p.адрес)+'</b></p>':'')+actions+'<details><summary>Источники координат</summary><ul>'+sources+'</ul></details></div>';
  h=reviewedGeographyHtml(reviewedStandalone(h,p),p,cities);
  let updated=replaceDiv(h,where,content);
  if(updated===null) {
    const markers=['<div class="card"><h2>Смотреть в наших роликах</h2>','<p class="muted">Атлас мест канала','</main>'];
    const anchor=markers.find(m=>h.includes(m));
    if(!anchor)throw Error('Cannot place the location block: '+p.якорь);
    updated=h.replace(anchor,()=>content+anchor);
  }
  const geo=/<script type="application\/ld\+json">([\s\S]*?)<\/script>/;
  if(!geo.test(updated))throw Error('Place structured metadata is missing: '+p.якорь);
  updated=updated.replace(geo,(_,payload)=>{
    const obj=JSON.parse(payload);
    if(!obj||Array.isArray(obj)||obj['@type']!=='TouristAttraction')throw Error('Unexpected place structured metadata: '+p.якорь);
    obj.address={...obj.address,'@type':'PostalAddress',...(p.адрес?{streetAddress:p.адрес}:{})};
    if(p.геопроверка.geography){
      obj.address.addressLocality=p.город;
      obj.address.addressCountry=p.страна;
      obj.address.addressRegion=p.рег;
    }
    obj.geo={'@type':'GeoCoordinates',latitude:p.lat,longitude:p.lng};
    if(p.геопроверка.displayName)obj.name=p.название;
    if(p.геопроверка.displayNote)obj.description=p.геопроверка.displayNote;
    if(historicalPoint(p))obj.disambiguatingDescription='Архивная точка из ролика, маршрут не предлагается.';
    return '<script type="application/ld+json">'+json(obj)+'</script>';
  });
  if(!historicalPoint(p)&&!updated.includes('../atlas-ui.js')){
    if(!updated.includes('</head>'))throw Error('Static script insertion point missing: '+p.якорь);
    updated=updated.replace('</head>',()=>deferred+'</head>');
  }
  return updated;
}

function reviewedLinks(h,places) {
  const bySlug=new Map(places.filter(p=>p.геопроверка?.displayName||p.геопроверка?.displayNote).map(p=>[p.якорь,p]));
  if(!bySlug.size)return h;
  return h.replace(/(<a\b[^>]*\bhref="\.\.\/m\/([a-z0-9][a-z0-9-]*)\.html"[^>]*>[\s\S]*?<\/a>)(\s*<span class="muted">— [^<]*<\/span>)?/g,
    (full,anchor,slug,time)=>{
      const p=bySlug.get(slug);
      if(!p)return full;
      const text=p.геопроверка.displayName?revisedLabel(anchor,esc(p.геопроверка.originalName),esc(p.название)):anchor;
      let meta=time||'';
      if(p.геопроверка.displayNote)meta=meta.replace('— с 0:00','— ссылка с начала ролика');
      const from=p.геопроверка.geography?.from;
      if(from)meta=meta.replace(', '+esc(from.city||from.country)+'</span>',()=>', '+esc(p.город)+'</span>');
      return text+meta;
    });
}
function reviewedVideos(places) {
  const groups=new Map();
  for(const p of places){
    if(!(p.геопроверка?.displayName||p.геопроверка?.displayNote))continue;
    for(const v of p.видео){
      if(typeof v.id!=='string'||!/^[A-Za-z0-9_-]{11}$/.test(v.id))throw Error('Unexpected public video ID for '+p.якорь);
      if(!groups.has(v.id))groups.set(v.id,[]);
      groups.get(v.id).push(p);
    }
  }
  return groups;
}

function cityHas(p,city){return p.гор===city.имя&&p.страна===city.страна;}
function cityMembers(places,city){
  return places.filter(p=>cityHas(p,city)&&exactPoint(p)&&p.геопроверка);
}
function cityMoves(places,city){
  const moved=places.filter(p=>p.геопроверка?.geography);
  const oldHere=p=>p.геопроверка.geography.from.cityIndex===city.имя&&p.геопроверка.geography.from.country===city.страна;
  return {arrivals:moved.filter(p=>!oldHere(p)&&cityHas(p,city)),departures:moved.filter(p=>oldHere(p)&&!cityHas(p,city))};
}
function cityListings(h,moves,city,all){
  if(!moves.arrivals.length&&!moves.departures.length)return h;
  const affected=new Set([...moves.arrivals,...moves.departures].map(p=>p.папка));
  const leaving=new Set(moves.departures.map(p=>p.якорь));
  const tiles=/<a\b[^>]*class="tile"[^>]*href="\.\.\/m\/([a-z0-9][a-z0-9-]*)\.html"[^>]*>[\s\S]*?<\/a>/g;
  const rows=/<li><a\b[^>]*href="\.\.\/m\/([a-z0-9][a-z0-9-]*)\.html"[^>]*>[\s\S]*?<\/li>/g;
  h=h.replace(tiles,(html,slug)=>leaving.has(slug)?'':html).replace(rows,(html,slug)=>leaving.has(slug)?'':html);
  const cityData=all.filter(p=>cityHas(p,city));
  const count=cityData.length;
  const films=new Set(cityData.flatMap(p=>p.видео.map(v=>v.id))).size;
  const recommendations=cityData.filter(p=>p.оценка==='советуем').length;
  const countLabel=N=>N%10===1 && N%100!==11?'место':N%10>=2&&N%10<=4&&(N%100<12||N%100>14)?'места':'мест';
  let statsReplacements=0;
  h=h.replace(/<div class="stats"><span><b>\d+<\/b> (?:место|места|мест)<\/span><span><b>\d+<\/b> роликов<\/span><span><b>\d+<\/b> советуем<\/span><\/div>/g,()=>{
    statsReplacements++;
    return '<div class="stats"><span><b>'+count+'</b> '+countLabel(count)+'</span><span><b>'+films+'</b> роликов</span><span><b>'+recommendations+'</b> советуем</span></div>';
  });
  if(statsReplacements!==1)throw Error('Missing city counters in '+city.слаг);
  h=h.replace(/(<title>[^<]*? — )\d+ (?:место|места|мест)(?=\s\|)/,(_,start)=>start+count+' '+countLabel(count))
    .replace(/(<meta property="og:title" content="[^"]*? — )\d+ (?:место|места|мест)(?=\s\|)/,(_,start)=>start+count+' '+countLabel(count))
    .replace(/(<meta (?:name="description"|property="og:description") content="[^"]*? и )\d+ (?:место|места|мест)( в городе [^"]*? из )\d+( роликов)/g,
      (_,start,middle,end)=>start+count+' '+countLabel(count)+middle+films+end)
    .replace(/<h2>Все места — \d+<\/h2>/,()=>'<h2>Все места — '+count+'</h2>');
  const categories=/<details><summary>([^<]+) — \d+<\/summary><ul>([\s\S]*?)<\/ul><\/details>/g;
  const matched=new Set();
  h=h.replace(categories,(full,label,body)=>{
    const folder=[...affected].find(name=>esc(name)===label);
    if(!folder)return full;
    matched.add(folder);
    for(const p of moves.arrivals.filter(p=>p.папка===folder)){
      if(!body.includes('href="../m/'+p.якорь+'.html"')){
        body+='<li><a href="../m/'+esc(p.якорь)+'.html">'+esc(p.название)+'</a>'+
          (historicalPoint(p)?' <span class="muted">архив</span>':'')+'</li>';
      }
    }
    const items=cityData.filter(p=>p.папка===folder).length;
    return items?'<details><summary>'+label+' — '+items+'</summary><ul>'+body+'</ul></details>':'';
  });
  if([...affected].some(folder=>!matched.has(folder)))throw Error('Expected city categories not found in '+city.слаг);
  if(affected.has('Еда')){
    h=h.replace(/<h2>Где поесть — \d+<\/h2>/,()=>'<h2>Где поесть — '+cityData.filter(p=>p.папка==='Еда').length+'</h2>');
  }
  return h;
}

function cityHtml(h, places, city) {
  const markers=cityMembers(places,city), moves=cityMoves(places,city);
  const departures=new Set([...moves.departures,...places.filter(p=>cityHas(p,city)&&p.геопроверка&&(p.источник_адреса||p.геопроверка.unlocated)&&!hasPoint(p))].map(p=>p.якорь));
  if(!markers.length&&!departures.size)return h;
  h=cityListings(h,moves,city,places);
  const layer=/(\bvar\s+t\s*=\s*)(\[\[[^\r\n]*?\]\]|\[\])(?=\s*[,;])/g;
  if([...h.matchAll(layer)].length!==1)throw Error('City map layer not found: '+city.слаг);
  return h.replace(layer,(full,prefix,payload)=>{
    const before=JSON.parse(payload), after=before.filter(pin=>!departures.has(pin[3]));
    for(const p of markers){
      const pin=[p.lat,p.lng,p.название+(historicalPoint(p)?' · архив':''),p.якорь];
      const i=after.findIndex(row=>row[3]===p.якорь);
      if(i<0)after.push(pin);else after[i]=pin;
    }
    return JSON.stringify(before)===JSON.stringify(after)?full:prefix+json(after);
  });
}

function distance(a,b){
  const rad=Math.PI/180;
  const x=Math.sin((a.lat-b.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lng-b.lng)*rad/2)**2;
  return 12742*Math.asin(Math.sqrt(Math.min(1,x)));
}
const distanceLabel=d=>d<1?Math.round(d*1000)+' м':d<10?d.toFixed(1).replace('.',',')+' км':Math.round(d)+' км';
const nearbyOpen='<div class="card"><h2>Рядом из нашего атласа</h2>';
function marketDistances(h,p,places){
  const yai=places.find(x=>x.якорь===marketCorrection.slug&&x.геопроверка?.correctionId===marketCorrection.id);
  if(!yai||!exactPoint(p)||historicalPoint(p))return h;
  if(p.якорь===yai.якорь){
    const nearest=places.filter(x=>x.якорь!==p.якорь&&x.страна===p.страна&&exactPoint(x)&&!historicalPoint(x))
      .map(x=>[x,distance(p,x)]).filter(([,d])=>d>=0.001).sort((a,b)=>a[1]-b[1]).slice(0,5);
    const block=nearbyOpen+'<ul>'+nearest.map(([x,d])=>'<li><a href="'+esc(x.якорь)+'.html">'+esc(x.название)+'</a> <span class="muted">— '+distanceLabel(d)+'</span></li>').join('')+'</ul></div>';
    return replaceDiv(h,nearbyOpen,block)??h.replace('<p class="muted">Атлас мест канала',()=>block+'<p class="muted">Атлас мест канала');
  }
  if(!marketCorrection.neighbors.includes(p.якорь))return h;
  const d=distance(p,yai);
  return replaceDiv(h,nearbyOpen,block=>block.replace(/(<a href="rynok-yay-mak\.html">[^<]*<\/a> <span class="muted">— )[^<]+(<\/span>)/,
    (_,before,after)=>before+distanceLabel(d)+after))??h;
}

function planFiles(input,workspace=root,options={}) {
  const place=(file)=>{
    const loc=path.join(workspace,file), real=fs.realpathSync(loc), base=fs.realpathSync(workspace);
    if(!real.startsWith(base+path.sep)||!fs.lstatSync(loc).isFile())throw Error('Not a regular Atlas file: '+file);
    return {file,loc,before:fs.readFileSync(loc,'utf8')};
  };
  const entry=place('index.html'), plan=inputPlan(entry.before,input,options);
  const files=[];
  const changes=[...plan.planned,...plan.corrected];
  if(changes.length){
    files.push({...entry,after:plan.index});
    const imported=changes.map(row=>row.updated), finalCatalogue=indexData(plan.index);
    const places=finalCatalogue.records.map(row=>row.value);
    for(const p of imported){
      const doc=place('m/'+p.якорь+'.html');
      files.push({...doc,after:marketDistances(placeHtml(doc.before,p,plan.cities),p,places)});
    }
    if(plan.corrected.length){
      for(const slug of marketCorrection.neighbors){
        const p=places.find(p=>p.якорь===slug);
        if(!p||imported.some(row=>row.якорь===slug))continue;
        const doc=place('m/'+slug+'.html');
        files.push({...doc,after:marketDistances(doc.before,p,places)});
      }
    }
    for(const city of finalCatalogue.cities){
      const pins=cityMembers(imported,city), moves=cityMoves(imported,city);
      if(!pins.length&&!moves.arrivals.length&&!moves.departures.length)continue;
      const doc=place('g/'+city.слаг+'.html');
      files.push({...doc,after:reviewedLinks(cityHtml(doc.before,places,city),pins)});
    }
    for(const [id,rows] of reviewedVideos(imported)){
      const doc=place('v/'+id+'.html');
      files.push({...doc,after:reviewedLinks(doc.before,rows)});
    }
  }
  return {...plan,files:files.filter(f=>f.before!==f.after)};
}
function writeFiles(files) {
  const staged=[], replaced=[];
  for(const f of files)if(fs.readFileSync(f.loc,'utf8')!==f.before)throw Error('Target changed after planning: '+f.file);
  const stage=(file, content)=>{
    const temp=file+'.atlas-geodata-'+randomUUID()+'.tmp';
    fs.writeFileSync(temp,content,{encoding:'utf8',flag:'wx'});
    staged.push(temp);
    return temp;
  };
  try {
    const todo=files.map(f=>[f,stage(f.loc,f.after)]);
    for(const [f,temp] of todo){
      if(fs.readFileSync(f.loc,'utf8')!==f.before)throw Error('Target changed during apply: '+f.file);
      fs.renameSync(temp,f.loc);
      replaced.push(f);
    }
  } catch(e) {
    for(const f of replaced.reverse()){
      if(fs.readFileSync(f.loc,'utf8')===f.after)fs.renameSync(stage(f.loc,f.before),f.loc);
    }
    throw e;
  } finally {
    for(const temp of staged)if(fs.existsSync(temp))fs.unlinkSync(temp);
  }
}
function cli(args) {
  const cmd=args.shift();
  if(cmd==='inventory'||cmd==='candidates'){
    const c=indexData(fs.readFileSync(path.join(root,'index.html'),'utf8'));
    if(cmd==='inventory'&&!args.length){console.log(JSON.stringify(summarize(c.records.map(x=>x.value)),null,2));return;}
    const all=candidates(c);
    let from=0,to=all.length;
    while(args.length){
      const flag=args.shift(), value=args.shift();
      if(!['--start','--end'].includes(flag)||!/^\d+$/.test(value||''))throw Error('Use --start/--end with non-negative integers');
      if(flag==='--start')from=Number(value);else to=Number(value);
    }
    if(!Number.isSafeInteger(from)||!Number.isSafeInteger(to)||from>to||to>all.length)throw Error('Slice is outside the current unresolved list');
    console.log(JSON.stringify(all.slice(from,to),null,2));
    return;
  }
  if(!['plan','apply'].includes(cmd)||args[0]!=='--input'||!(args.length===2||args.length===3&&args[2]==='--move-yai-mak'))throw Error('Use inventory | candidates [--start N --end N] | plan/apply --input FILE [--move-yai-mak]');
  const plan=planFiles(JSON.parse(fs.readFileSync(args[1],'utf8').replace(/^\uFEFF/,'')),root,{moveYaiMak:args[2]==='--move-yai-mak'});
  if(cmd==='apply')writeFiles(plan.files);
  console.log(JSON.stringify({mode:cmd,before:plan.before,after:plan.after,applied:cmd==='apply'?plan.planned.length:0,
    candidates:plan.planned.map(x=>x.updated.якорь),correctedExisting:plan.corrected.map(x=>x.updated.якорь),unchanged:plan.skipped,files:plan.files.map(f=>f.file)},null,2));
}
module.exports={indexData,candidates,inputPlan,summarize,placeHtml,cityHtml,cityMembers,cityMoves,reviewedLinks,reviewedVideos,marketDistances,planFiles,writeFiles};
if(require.main===module){
  try{cli(process.argv.slice(2));}catch(e){console.error(e.message);process.exitCode=1;}
}
