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
  'erofey-pavlovich':'gostinitsa-erofey-pavlovich',
  ussuriysk:'kafe-dunin', birobidzhan:'kafe-u-kolyana', manzherok:'manzherok',
  trat:'koh-chang-pier', krasnoyarsk:'krasnoyarsk', kyzylozek:'kyzylozek',
  srostki:'srostki', schelkovo:'restoran-dyadya-vano', absheron:'rozovoe-ozero-masazyr',
  inya:'sliyanie-chui-i-katuni', ustmuny:'ustmuny-bereg-katuni',
  'velikiy-ustyug':'velikiy-ustyug'
};
const auditUnlocated = {"kafeshka-laeng":{"name":"Кафе JA-PANG, Ко Самет","note":"Вывеску JA-PANG видно в конце выпуска. Это кафе на пляже Ао Ной На. Карту владельца проверил; сторонние метки расходятся, поэтому отдельную точку в Атласе не ставлю.","query":"JA-PANG kohsamed, 101 Phe, Ao Noi Na, Koh Samet","address":"101 Phe, Ao Noi Na, Koh Samet, Rayong 21160, Thailand","addressUrl":"https://maps.app.goo.gl/v3jftmcMGmNjuU576","seconds":3964,"sources":["https://rutube.ru/video/3c9f47c55e1e21780e521903e3b01ce7/?t=3964","https://www.lemon8-app.com/%40ja.pang.cafe/7555478113304461842?region=th","https://maps.app.goo.gl/v3jftmcMGmNjuU576"]},"otel-bonvayazh":{"name":"Остановка на Ко Самете — место уточняется","note":"На этом фрагменте мы едем искать пляж на Ко Самете. Название «Бонваяж» и конкретный отель по кадрам не подтвердились, поэтому маршрут к старой точке убран.","query":"Koh Samet, Rayong, Thailand","sources":["https://rutube.ru/video/3c9f47c55e1e21780e521903e3b01ce7/?t=774"]},"arenda-baykov-somlen":{"name":"Аренда байка на Фукуоке — адрес уточняется","note":"В ролике видна передача байка на улице, но не вывеска или офис проката. Адрес проката не подтверждён; показаны кадры из выпуска без маршрута.","query":"An Thoi, Phu Quoc, Vietnam","sources":["https://rutube.ru/video/6e23011824b64f3622b61947324d8e3f/?t=1559"]},"minimarket-bkxi":{"name":"Mini Big C у Crystal Palace — адрес уточняется","note":"У Crystal Palace был Mini Big C; соседний 7-Eleven — другой магазин. Конкретный вход Mini Big C не подтверждён, точку отеля за него не выдаём.","query":"Mini Big C near Crystal Palace Luxury Hotel Pattaya","sources":["https://www.hotel.com.au/pattaya-north/crystal-palace-luxury-hotel-pattaya.htm"]},"seven":{"name":"7-Eleven из разных выпусков","note":"В этой подборке несколько магазинов из разных поездок. Раньше все фрагменты вели к одной точке в Районге, хотя это разные магазины. Не используйте карточку как адрес конкретного филиала.","query":"7-Eleven Thailand","sources":["https://rutube.ru/video/63638cf4780602f52a1b49ac0c99f4c0/?t=205","https://rutube.ru/video/011205fbb88091343369b3c74d11eefd/?t=726"]},"pitstseriya":{"name":"I Love Pizza из поездки в Районг — адрес уточняется","note":"В выпуске видно киоск I Love Pizza, но конкретный филиал не подтверждён. Старая точка вела в центр Районга, не к киоску.","query":"I Love Pizza, Rayong, Thailand","sources":["https://rutube.ru/video/63638cf4780602f52a1b49ac0c99f4c0/?t=460"]},"kakana-bich-rezort":{"name":"Отель на Ко Чанге — название уточняется","note":"Ролик показывает курорт на острове Ко Чанг, но по кадрам не удалось подтвердить название «Какана» или вход. Прежняя метка показывала центр острова.","query":"Koh Chang resort, Trat, Thailand","sources":["https://rutube.ru/video/5278489f8be83b50ccd7c6495fe6fcc0/?t=905"]},"plyazh-vozle-otelya-kakana-bich-rezort":{"name":"Пляж у отеля на Ко Чанге — место уточняется","note":"В выпуске показан пляж на западном берегу Ко Чанга, но точное название отеля и подход к пляжу не подтверждены. Старый маршрут вёл в центр острова.","query":"West coast beach, Koh Chang, Trat, Thailand","sources":["https://rutube.ru/video/5278489f8be83b50ccd7c6495fe6fcc0/?t=905"]},"kafebar":{"name":"Кафе-бар на Ко Чанге — адрес уточняется","note":"Окрестности в кадрах узнаются, но само кафе и его вход не удалось надёжно опознать. Старая точка вела в центр острова, она снята.","query":"Cafe on Koh Chang, Trat, Thailand","sources":["https://rutube.ru/video/ebb05106c48acc2268263c89540de4a2/?t=1061"]},"magazin-czhe-moo":{"name":"CJ MORE на Ко Чанге — филиал уточняется","note":"В кадре видна вывеска CJ MORE. На острове несколько магазинов этой сети, конкретный филиал пока не определён. Точка центра острова снята.","query":"CJ MORE, Koh Chang, Trat, Thailand","sources":["https://rutube.ru/video/5278489f8be83b50ccd7c6495fe6fcc0/?t=424","https://map.longdo.com/p/A10897511","https://map.longdo.com/p/A10897503"]},"faershou-v-otele-koka-kona-rezort":{"name":"Огненное шоу на Ко Чанге — площадка уточняется","note":"После поездки по острову в кадре видно огненное шоу. Название отеля и площадка не подтверждены, а из ролика нельзя сделать вывод о действующем расписании.","query":"Fire show Koh Chang, Trat, Thailand","seconds":1310,"sources":["https://rutube.ru/video/5278489f8be83b50ccd7c6495fe6fcc0/?t=1310"]},"kafe-kiss-fud-end-drink":{"name":"Kiss Food & Drink и кафе у Empire Tower — два эпизода","note":"В ролике от октября 2025 года показан Kiss Food & Drink у рынка Ромпхо. В ролике от ноября 2024 года это кафе напротив Empire Tower, точное название не подтверждено. Одного адреса для двух сцен нет.","query":"Kiss Food & Drink Rompho Market Jomtien","sources":["https://www.youtube.com/watch?v=9N6fy27tyNM&t=562","https://www.youtube.com/watch?v=FwCqCPgDPD4&t=1345","https://maps.app.goo.gl/N8AkpFirgFYhvPuH6"]},"sinyaya-krevetka":{"name":"Блюда с креветками — эпизоды из разных мест","note":"Карточка собирает кадры из нескольких рынков и кафе. Подтверждённого заведения с названием «Синяя Креветка» для этих эпизодов нет, поэтому общий маршрут отключён.","query":"Shrimp and seafood in Pattaya","sources":["https://www.youtube.com/watch?v=9N6fy27tyNM&t=694","https://www.youtube.com/watch?v=a3wTjM9aglI&t=683"]}};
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
function applyLocationAudit(record){
  const u=auditUnlocated[record.якорь];
  if(!u)return record;
  const originalName=record.геопроверка?.originalName||record.название;
  record.название=u.name; record.lat=null; record.lng=null; record.карта=null;
  record.точность='не подтверждено'; record.примерно=true; record.местоположение=u.note;
  record.en=u.query;
  record.геопроверка={unlocated:true,displayName:u.name,originalName,displayNote:u.note,sourceUrls:u.sources};
  if(u.address){
    record.адрес=u.address;record.источник_адреса=u.addressUrl;record.метка_источника_адреса="Карта владельца";
  }
  if(u.seconds&&record.видео.length===1)record.видео[0].сек=u.seconds;
  return record;
}
function correctCatalogue(record) {
  applyLocationAudit(record);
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
  if (slug==='hardalan') h=h.replaceAll('href="../g/gabala.html">Все наши места: Габала','href="../g/absheron.html">Все наши места: Абшерон');
  if (slug==='obzornaya-ploschadka-the-pek') h=h.replace(/<span class="badge good">[^<]*<\/span>/g,'<span class="tag">Архив</span>');
  if (slug==='kafeshka-laeng') h=h.replace(/data-src="(https:\/\/rutube\.ru\/play\/embed\/3c9f47c55e1e21780e521903e3b01ce7\?t=)3873/g,(_,prefix)=>'data-src="'+prefix+'3964');
  if (record && descriptions[slug]) h=h.replaceAll(...descriptions[slug]);

  const first = record?.видео[0];
  h=h.replace(/data-src="https:\/\/rutube\.ru\/play\/embed\/([a-f0-9]{32})\?t=(\d+)(?:&amp;autoplay=1)?"/g,(full,hash,t)=>
    isWrong(hash,first?.id) ? 'data-src="'+replacement(hash,first?.id,t,true)+'"' : full);
  if(file==='v/SrdzEDb1hLM.html'){
    h=h.replace(/(<li><a href="\.\.\/m\/kafeshka-laeng\.html">[\s\S]*?<\/li>)/g,row=>row.replace('с 1:04:33','с 1:06:04').replace('SrdzEDb1hLM?t=3873','SrdzEDb1hLM?t=3964'));
  }
  const retimed = {'ne-ukazano-zerkalnyy-shar-na-gore-khao-phra-khru':['ef1408c6bf37676b1623073c090358a9','ZKNbUo-afEM',0,1569], 'natsionalnyy-park-tailanda':['3c9f47c55e1e21780e521903e3b01ce7','SrdzEDb1hLM',774,850], 'faershou-v-otele-koka-kona-rezort':['5278489f8be83b50ccd7c6495fe6fcc0','WaVWRQc6tWw',1228,1310], 'kafeshka-laeng':['3c9f47c55e1e21780e521903e3b01ce7','SrdzEDb1hLM',3873,3964]};
  const stamp=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
  for(const [key,[hash,id,old,next]] of Object.entries(retimed)){
    if(record?.якорь===key){
      h=h.replace('data-src="https://rutube.ru/play/embed/'+hash+'?t='+old+'&amp;autoplay=1"','data-src="https://rutube.ru/play/embed/'+hash+'?t='+next+'&amp;autoplay=1"');
      h=h.replace(/(<div class="player"[\s\S]*?<button aria-label="Смотреть с )[\d:]+"/,(_,label)=>label+stamp(next)+'"');
    }
    if(file==='v/'+id+'.html')h=h.replace(/<li><a href="\.\.\/m\/[a-z0-9-]+\.html">[\s\S]*?<\/li>/g,l=>l.includes('../m/'+key+'.html')?
      l.replace('youtu.be/'+id+'?t='+old,'youtu.be/'+id+'?t='+next)
       .replace(/— (?:с [\d:]+|ссылка с начала ролика)(?=,|<)/,'— с '+stamp(next)) : l);
  }
  if(slug==='ne-ukazano-zerkalnyy-shar-na-gore-khao-phra-khru')h=h.replace(/<div class="card"><h2>Цены из обзоров<\/h2><ul>[\s\S]*?<\/ul><\/div>/,'');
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
  write('g/gabala.html','<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Места перенесены в Абшерон | Атлас мест</title>'+style+'</head><body><main><h1>Уточнение места съёмки</h1><p>Этот эпизод снят у озера Масазыр в Абшероне, а не в Габале.</p><div class="btns"><a class="btn" href="absheron.html">Все наши места: Абшерон →</a><a class="btn" href="../">Весь Атлас</a></div></main></body></html>\n');
  update('sitemap.xml',s=>{
    s=s.replace("<url><loc>"+base+"g/gabala.html</loc></url>","");
    const rows=Object.keys(citySamples).map(k=>'<url><loc>'+base+'g/'+k+'.html</loc></url>');
    const missing=rows.filter(row=>!s.includes(row)).join('');
    return missing ? s.replace('</urlset>',missing+'</urlset>') : s;
  });
  for (const dir of ['m','v','g']) for (const file of fs.readdirSync(path.join(root,dir))) if(file.endsWith('.html'))
    update(dir+'/'+file,h=>correctStatic(dir+'/'+file,h,bySlug));
}
module.exports={badVideos,wrongBeer,partOne,citySamples,correctCatalogue,staticLinkPass};
