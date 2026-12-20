'use strict';
const fs = require('node:fs');
const path = require('node:path');

const base = 'https://yulya-dima.github.io/atlas/';
const badVideos = {
  '5dccefdcd79222e4aa47515563ce9977':'bjVKdVP5XZM',
  'c0afa684a1cf4f497cbc9aa7efed9e7b':'zDBzr5IKLaw',
  '1ce5a4202aae42917777713bb5d0c709':'LpYW0UlHDwU',
  '746ceff82421db2884bfbef5516e64d4':'CETvA0UKHnE',
  'b3ab6ab8b2ceac0732209fb8c11e3d4b':'ETYgQPNzIjM',
  '238062c36afe29d3a6f59c36e1ed9d20':'TiaBMm2OJpo',
  '6e34ac026cffb4068592aa3e9e957317':'clOxJRJri0c',
  'aee59bc5746cd00df8370b33bc609958':'Wz7f9eWLinw'
};
const wrongBeer = '4ab274cf1e249a12c0dc21a2bf8f9718';
const partOne = '3FudmedeqIQ';
const verifiedMirrors = {TiaBMm2OJpo:'0094f5ad9dc209b243c0c02e42324a2d'};
const citySamples = {
  novosibirsk:'novosibirsk', habarovsk:'habarovsk', kultuk:'kultuk',
  nahodka:'buhta-lashkevicha', 'ilinka-buryatiya':'goryachiy-istochnik-ilinka',
  'erofey-pavlovich':'gostinitsa-erofey-pavlovich', gabala:'hardalan',
  ussuriysk:'kafe-dunin', birobidzhan:'kafe-u-kolyana', manzherok:'manzherok',
  trat:'koh-chang-pier', krasnoyarsk:'krasnoyarsk', kyzylozek:'kyzylozek',
  srostki:'srostki', schelkovo:'restoran-dyadya-vano', absheron:'rozovoe-ozero-masazyr',
  inya:'sliyanie-chui-i-katuni', ustmuny:'ustmuny-bereg-katuni',
  'velikiy-ustyug':'velikiy-ustyug'
};
const relocated = new Set(['fruktovaya-plantatsiya-fruit-garden','chiang-mai-elephant-village']);
const descriptions = {
  "win-wonders": ["Win Wonders — необычное место на Фукуоке, напоминающее Европу. Красивый парк с гондолами и фонтанами, хорошее место для фото. Шоу русалок оказалось дорогим и не впечатляющим, поэтому мы его пропустили.","В начале выпуска обсуждаем вход в парк VinWonders и шоу русалок. На шоу мы не пошли. По каналам на гондоле катались уже в Grand World."],
  "kafe-amazon": ["Кафе Amazon в Паттайе","Кафе Amazon в саду тюльпанов в Районге"],
  "plyazh-ao-pakarang": ["Ао Пакаранг — дальний пляж острова Ко Самет, рядом с территорией отеля Kira Beach Resort.","Ао Пакаранг — пляж на южной оконечности Ко Самета, рядом с Nimmanoradee Resort."],
  "kafe-dunin": ["Кафе Дунин — уютная точка питания на рынке во Владивостоке.","Кафе «Дунин» — небольшое кафе у Китайского рынка в Уссурийске."],
  'fruktovaya-plantatsiya-fruit-garden': ['Fruit Garden под Чианг Маи','Pumin Fruit Garden под Паттайей'],
  'chiang-mai-elephant-village':['В деревне Чианг Май Элефант Вилладж мы оказались','В Hill Tribe Village под Паттайей мы оказались'],
  'ban-phe-pier':['Ban Phe Pier — небольшой пирс на острове Самет в Таиланде. Отсюда отправляются лодки к пляжам острова. Мы пользовались им для перемещения по острову.','Пирс Бан Пхе находится на материке, в провинции Районг. Отсюда отправляются лодки на остров Ко Самет.']
};
const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const allBad = Object.keys(badVideos);
function isWrong(hash,id) {
  return Object.hasOwn(badVideos,hash) || (hash === wrongBeer && id === partOne);
}
function replacement(hash,id,t,embed=false) {
  const video = badVideos[hash] || id, mirror = verifiedMirrors[video];
  if (mirror) return embed ? 'https://rutube.ru/play/embed/'+mirror+'?t='+t+'&amp;autoplay=1' : 'https://rutube.ru/video/'+mirror+'/?t='+t;
  return embed ? 'https://www.youtube-nocookie.com/embed/'+video+'?start='+t+'&amp;autoplay=1' : 'https://youtu.be/'+video+'?t='+t;
}
function updatedEvidence(s) {
  const m = s.match(/^https:\/\/rutube\.ru\/video\/([a-f0-9]{32})\/?(?:\?t=(\d+))?$/);
  return m && Object.hasOwn(badVideos,m[1]) ? replacement(m[1],badVideos[m[1]],m[2]||'0') : s;
}
function correctCatalogue(record) {
  for (const v of record.видео || []) if (isWrong(v.rutube,v.id)) v.rutube=verifiedMirrors[v.id]||'';
  if (record.геопроверка?.sourceUrls) record.геопроверка.sourceUrls=record.геопроверка.sourceUrls.map(updatedEvidence);
  const text=descriptions[record.якорь];
  if(text && record.отзыв) record.отзыв=record.отзыв.replace(...text);
  if(record.якорь==='kafe-dunin'){
    record.en='Dunin Cafe, Ussuriysk';
    record.карта='https://www.google.com/maps/search/?api=1&query=43.825882799999995%2C131.9508182';
  }
  if(record.якорь==='win-wonders') record.en='VinWonders Phú Quốc';
  return record;
}
function correctStatic(file,h,bySlug) {
  const slug=path.basename(file,'.html'), record=file.startsWith('m/') ? bySlug.get(slug) : null;
  if (relocated.has(slug)) h=h.replace(/href="\.\.\/g\/chiang-may\.html">Все наши места: Чианг Май →/g,
    'href="../g/pattayya.html">Все наши места: Паттайя →');
  if (record && descriptions[slug]) h=h.replaceAll(...descriptions[slug]);

  const first = record?.видео[0];
  h=h.replace(/data-src="https:\/\/rutube\.ru\/play\/embed\/([a-f0-9]{32})\?t=(\d+)(?:&amp;autoplay=1)?"/g,(full,hash,t)=>
    isWrong(hash,first?.id) ? 'data-src="'+replacement(hash,first?.id,t,true)+'"' : full);
  const episode = file.startsWith('v/') ? slug : null;
  const sourcePattern=/<a\b([^>]*?)href="https:\/\/rutube\.ru\/video\/([a-f0-9]{32})\/?(?:\?t=(\d+))?"([^>]*)>([\s\S]*?)<\/a>/g;
  h=h.replace(sourcePattern,(full,left,hash,t,right,label)=>{
    if (!isWrong(hash,episode)) return full;
    const id=badVideos[hash]||episode;
    if (/RUTUBE/i.test(label) && !verifiedMirrors[id]) return '';
    return '<a'+left+'href="'+replacement(hash,id,t||'0')+'"'+right+'>'+label+'</a>';
  });
  return h;
}
function publicCityPage(slug, exemplar, places, style) {
  const name=exemplar.город, country=exemplar.страна;
  const members=places.filter(p=>p.город===name && p.страна===country)
    .sort((a,b)=>a.название.localeCompare(b.название,'ru'));
  const t=esc(name)+' — наши места';
  return '<!doctype html><html lang="ru"><head><meta charset="utf-8">'+
    '<meta name="viewport" content="width=device-width, initial-scale=1"><title>'+t+' | Атлас мест</title>'+
    '<meta name="description" content="Все места в подборке «'+esc(name)+'» из путешествий Юли и Димы.">'+
    '<link rel="canonical" href="'+base+'g/'+slug+'.html">'+style+'</head><body><main>'+
    '<a class="logo" href="../"><img src="../logo-64.png" width="44" height="44" alt=""><span>Атлас мест<small>Юля и Дима</small></span></a>'+
    '<div class="crumbs"><a href="../">Атлас мест</a> · '+esc(country)+'</div><h1>'+t+'</h1>'+
    '<div class="card"><h2>Наши места: '+members.length+'</h2><ul>'+
    members.map(p=>'<li><a href="../m/'+esc(p.якорь)+'.html">'+esc(p.название)+'</a> <span class="muted">· '+esc(p.тип)+'</span></li>').join('')+
    '</ul></div><div class="btns"><a class="btn" href="../">Весь Атлас</a></div></main></body></html>\n';
}
function oldCityAlias(style){
  return '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
    '<title>Места перенесены в Паттайю | Атлас мест</title><link rel="canonical" href="'+base+
    'g/pattayya.html"><meta name="robots" content="noindex">'+style+'</head><body><main><h1>Эти места находятся в Паттайе</h1>'+
    '<p>Фруктовый сад Pumin и пруд Hill Tribe Village больше не относятся к подборке «Чианг Май».</p>'+
    '<div class="btns"><a class="btn" href="pattayya.html">Все наши места: Паттайя →</a><a class="btn" href="../">Весь Атлас</a></div>'+
    '</main></body></html>\n';
}
function staticLinkPass({root,read,update,write,places}) {
  const bySlug=new Map(places.map(p=>[p.якорь,p]));
  const style=read('g/aktash.html').match(/<style>[\s\S]*?<\/style>/)?.[0];
  if(!style) throw Error('Missing Atlas city styles');
  for(const [slug,anchor] of Object.entries(citySamples)){
    const p=bySlug.get(anchor);
    if(!p?.город)throw Error('Missing city exemplar '+anchor);
    write('g/'+slug+'.html',publicCityPage(slug,p,places,style));
  }
  write('g/chiang-may.html',oldCityAlias(style));
  update('sitemap.xml',s=>{
    const rows=Object.keys(citySamples).map(k=>'<url><loc>'+base+'g/'+k+'.html</loc></url>');
    const missing=rows.filter(row=>!s.includes(row)).join('');
    return missing ? s.replace('</urlset>',missing+'</urlset>') : s;
  });
  for (const dir of ['m','v','g']) for (const file of fs.readdirSync(path.join(root,dir))) if(file.endsWith('.html'))
    update(dir+'/'+file,h=>correctStatic(dir+'/'+file,h,bySlug));
}
module.exports={badVideos,wrongBeer,partOne,citySamples,correctCatalogue,staticLinkPass};
