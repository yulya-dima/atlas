/* Reapply the public HTML templates' accuracy fixes after rebuilding place pages.
 * Run with: node scripts/sync-static-pages.cjs [--check]
 * The generator that originally exported HTML is not in this checkout.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {hasPoint, exactPoint, routePoint, placeQuery, priceSource} = require('../atlas-ui.js');
const geodata = require('./atlas-geodata.cjs');
const {staticLinkPass}=require('./atlas-link-fixes.cjs');
const root = path.join(__dirname, '..');
const checkOnly = process.argv.includes('--check');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const index = read('index.html');
const atlasCities=geodata.indexData(index).cities;
const places = JSON.parse(index.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1]);
const bySlug = new Map(places.map(p => [p.якорь, p]));
let modified = 0;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const jsJson = value => JSON.stringify(value).replace(/</g,'\\u003c');
const market = bySlug.get('rynok-meklong');
const oldMarket = 'rynok-na-relsah-mekhlong';
const oldMarketTitle = 'Рынок на рельсах Мэкхлонг';
const originalMarketTitle = 'Рынок Мэклонг (поезд на рынке)';
const trackedChanges = [];
const precisionReview = new Set(['apteka-chikanu', 'ulitsa-gde-snimali-film-brilliantovaya-ruka']);

function update(file, transform) {
  const before = read(file);
  const after = transform(before);
  if (before === after) return;
  if (!checkOnly) fs.writeFileSync(path.join(root,file), after, 'utf8');
  trackedChanges.push(file);
  modified++;
}

function divBlock(source, opening, transform) {
  const start = source.indexOf(opening);
  if (start < 0) return source;
  const tags = /<\/?div\b[^>]*>/gi;
  tags.lastIndex = start;
  let m, depth = 0;
  while ((m = tags.exec(source))) {
    depth += /^<\//.test(m[0]) ? -1 : 1;
    if (depth === 0) return source.slice(0,start)+transform(source.slice(start,tags.lastIndex))+source.slice(tags.lastIndex);
  }
  throw Error('Unclosed static block: '+opening);
}

function safeWhere(p) {
  if (p.геопроверка?.unlocated) {
    return '<div class="card"><h2>Где это</h2><p class="muted">'+esc(p.местоположение)+'</p><div class="btns"><a class="btn" href="../#'+esc(p.якорь)+'">Открыть в атласе</a></div></div>';
  }
  const q = encodeURIComponent(placeQuery(p));
  const note = p.местоположение || (hasPoint(p)
    ? 'Точка примерная, не используйте её как адрес назначения.'
    : 'Точное местоположение пока не подтверждено.');
  return '<div class="card"><h2>Где это</h2><p class="muted">'+esc(note)+'</p><div class="btns">'+
    '<a class="btn" href="https://www.google.com/maps/search/?api=1&amp;query='+q+'">Найти по названию в Google Картах</a>'+
    '<a class="btn" href="https://yandex.ru/maps/?text='+q+'">Найти по названию в Яндекс Картах</a>'+
    '<a class="btn" href="../#'+esc(p.якорь)+'">'+(hasPoint(p)?'На карте атласа':'Открыть в атласе')+'</a></div></div>';
}

function exactWhere(p) {
  const x = p.lat + ',' + p.lng;
  const site = p.страница_места ? '<a class="btn" href="'+esc(p.страница_места)+'">Страница заведения</a>' : '';
  return '<div class="card"><h2>Где это</h2><p><b>'+esc(p.адрес)+'</b></p><div class="muted">'+x+
    '</div><div class="btns"><a class="btn" href="'+esc(p.карта)+'">Проверенный вход на Яндекс Картах</a>'+
    '<a class="btn" href="https://www.google.com/maps/dir/?api=1&amp;destination='+x+'">🧭 Маршрут в Google</a>'+
    '<a class="btn" href="https://yandex.ru/maps/?rtext=~'+x+'&amp;rtt=auto">🧭 Маршрут в Яндексе</a>'+
    '<a class="btn" href="../#'+esc(p.якорь)+'">На карте атласа</a>'+site+
    '<button class="btn" type="button" data-atlas-copy="'+x+'" data-copy-taxi="true" hidden>🚕 Для такси Grab / Bolt</button>'+
    '<span data-copy-status role="status"></span></div></div>';
}
function exactNearby(p){
  const radians = n => n * Math.PI / 180;
  const dist = q => {
    const a = Math.sin(radians(q.lat-p.lat)/2)**2 + Math.cos(radians(p.lat))*Math.cos(radians(q.lat))*Math.sin(radians(q.lng-p.lng)/2)**2;
    return 12742 * Math.asin(Math.sqrt(Math.min(1,a)));
  };
  const nearby = places.filter(q => q !== p && q.страна === p.страна && routePoint(q)).map(q => [q,dist(q)])
    .filter(([,d]) => d >= 0.001).sort((a,b) => a[1]-b[1]).slice(0,5);
  return nearby.length ? nearbyHeading+'<ul>'+nearby.map(([q,d]) => '<li><a href="'+esc(q.якорь)+'.html">'+
    esc(q.название)+'</a> <span class="muted">— '+(d<1?Math.round(d*1000)+' м':d.toFixed(1).replace('.',',')+' км')+
    '</span></li>').join('')+'</ul></div>' : '';
}

function dateText(date) {
  return new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'})
    .format(new Date(date+'T00:00:00Z')).replace(/\s*г\.$/,'');
}
function clock(seconds) {
  const pad = x => String(x).padStart(2,'0');
  return seconds >= 3600 ? Math.floor(seconds/3600)+':'+pad(Math.floor(seconds%3600/60))+':'+pad(seconds%60)
    : Math.floor(seconds/60)+':'+pad(seconds%60);
}
function videos(p) {
  return '<div class="card"><h2>Смотреть в наших роликах</h2>'+p.видео.map(v =>
    '<div><b>'+esc(v.название)+'</b><div class="muted">'+dateText(v.дата)+' · место с '+clock(v.сек)+
    ' · <a href="../v/'+esc(v.id)+'.html">все места ролика</a></div><div class="btns">'+
    '<a class="btn" href="https://youtu.be/'+esc(v.id)+'?t='+v.сек+'">▶ YouTube</a>'+
    (v.rutube?'<a class="btn" href="https://rutube.ru/video/'+esc(v.rutube)+'/?t='+v.сек+'">▶ RUTUBE</a>':'')+
    (v.vk?'<a class="btn" href="https://vkvideo.ru/video-226932358_'+esc(v.vk)+'?t='+v.сек+'">▶ ВК Видео</a>':'')+
    '</div></div>').join('')+'</div>';
}
const geoScript = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/;
const priceHeading = '<div class="card"><h2>Цены из обзоров</h2>';
const whereHeading = '<div class="card"><h2>Где это</h2>';
const nearbyHeading = '<div class="card"><h2>Рядом из нашего атласа</h2>';
const oldCopy = /<button class="btn" onclick="navigator\.clipboard\.writeText\('([^']+)'\);this\.textContent='Координаты скопированы — вставьте в Grab или Bolt'">🚕 Для такси Grab \/ Bolt<\/button>/;
const sharedCopyScript = '<style>[data-atlas-copy][hidden]{display:none}</style><script src="../atlas-ui.js" defer></script>';

for (const p of places) {
  update('m/'+p.якорь+'.html', source => {
    let h = source.replace(/<h2>Цены(?: на \d{4} год)? — на момент съёмки<\/h2>/g,'<h2>Цены из обзоров</h2>');
    if(p.якорь==='dyutifri'&&!p.совет&&p.геопроверка?.geography){
      h=h.replace('<div class="note"><b>Совет:</b> Купите вино и перелейте его в термос, чтобы насладиться им позже.</div>','');
    }
    if (!hasPoint(p) && p.источник_адреса) {
      const publishedAddress=whereHeading+'<p><b>'+esc(p.адрес)+'</b></p><p class="muted">'+esc(p.местоположение)+'</p>'+
        '<div class="btns"><a class="btn" href="'+esc(p.источник_адреса)+'">Источник адреса</a></div></div>';
      h=h.includes(whereHeading) ? divBlock(h,whereHeading,()=>publishedAddress)
        : h.replace('<div class="card"><h2>Смотреть в наших роликах</h2>', anchor=>publishedAddress+anchor);
      if(!h.includes(publishedAddress)) throw Error('Address section not rendered: '+p.якорь);
    } else if (!exactPoint(p) && h.includes(whereHeading)) {
      h = divBlock(h,whereHeading,() => safeWhere(p));
      h = h.replace(geoScript, (full, payload) => {
        if (!/,\s*"geo":/.test(payload)) return full;
        const obj=JSON.parse(payload);
        delete obj.geo;
        return '<script type="application/ld+json">'+jsJson(obj)+'</script>';
      });
    } else if (oldCopy.test(h)) {
      h = h.replace(oldCopy, (_,value) => '<button class="btn" type="button" data-atlas-copy="'+esc(value)+
        '" data-copy-taxi="true" hidden>🚕 Для такси Grab / Bolt</button><span data-copy-status role="status"></span>');
      if (!h.includes('../atlas-ui.js')) h = h.replace('</head>',sharedCopyScript+'</head>');
    }
    h = divBlock(h,nearbyHeading, block => {
      if (!routePoint(p)) return '';
      const li=/<li><a href="([a-z0-9-]+)\.html">[\s\S]*?<\/a>\s*<span class="muted">— ([^<]+)<\/span><\/li>/gi;
      const clean=block.replace(li,(full, slug, distance) => {
        const other=bySlug.get(slug);
        return other && routePoint(other) && !/^0\s*м$/.test(distance.trim()) ? full : '';
      });
      return clean.includes('<li>')?clean:'';
    });
    if (p.цены.some(price => priceSource(price))) {
      h=divBlock(h,priceHeading,() => priceHeading+'<ul>'+p.цены.map(price => {
        const sourceText=priceSource(price);
        return '<li>'+esc(price.товар)+' — <b>'+esc(price.стоимость)+'</b>'+
          (sourceText?' <small class="muted">('+esc(sourceText)+')</small>':'')+'</li>';
      }).join('')+'</ul></div>');
    }
    if (p.геопроверка) h=geodata.placeHtml(h,p,atlasCities);
    if(p.геопроверка && ['c-bech','ozero-s-lotosami-rayong','nochnoy-rynok-dzhomten-s-melnitsey','rynok-s-melnitsey-v-dzhomtene'].includes(p.якорь)&&h.includes(nearbyHeading)) h=divBlock(h,nearbyHeading,()=>exactNearby(p));
    if (p.адрес && exactPoint(p) && !p.геопроверка) {
      h=divBlock(h,whereHeading,() => exactWhere(p));
      if (!h.includes('../atlas-ui.js')) h=h.replace('</head>',sharedCopyScript+'</head>');
      h=h.replace(geoScript,(_,payload) => {
        const obj=JSON.parse(payload);
        obj.address.streetAddress=p.адрес;
        obj.geo={'@type':'GeoCoordinates',latitude:p.lat,longitude:p.lng};
        return '<script type="application/ld+json">'+jsJson(obj)+'</script>';
      });
      if (h.includes(nearbyHeading)) h=divBlock(h,nearbyHeading,() => exactNearby(p));
      else h=h.replace('<p class="muted">Атлас мест канала',()=>exactNearby(p)+'<p class="muted">Атлас мест канала');
    }
    h=geodata.marketDistances(h,p,places);
    if (p !== market) return h;
    h=h.replaceAll(originalMarketTitle,p.название).replaceAll('Бангкок, Таиланд','Самутсонгкхрам, Таиланд');
    h=h.replace(/<meta (name="description"|property="og:description") content="[^"]*">/g,
      (_, key) => '<meta '+key+' content="'+esc(p.отзыв)+'">');
    h=h.replace(/<p><a class="btn" href="\.\.\/g\/bangkok\.html">Все наши места: Бангкок →<\/a><\/p>/g,'');
    h=divBlock(h,'<div class="card"><h2>Наш отзыв</h2>',() =>
      '<div class="card"><h2>Наш отзыв</h2><p>'+esc(p.отзыв)+'</p></div>');
    h=divBlock(h,'<div class="card"><h2>Смотреть в наших роликах</h2>',() => videos(p));
    h=h.replace(geoScript,(_,payload) => {
      const obj=JSON.parse(payload);
      obj.name=p.название;
      obj.description=p.отзыв;
      obj.address.addressLocality=p.город;
      obj.address.addressRegion=p.рег;
      delete obj.geo;
      obj.subjectOf=p.видео.map(v=>({
        '@type':'VideoObject', name:v.название, uploadDate:v.дата,
        thumbnailUrl:'https://i.ytimg.com/vi/'+v.id+'/hqdefault.jpg',
        embedUrl:'https://www.youtube.com/embed/'+v.id+'?start='+v.сек,
        description:p.название+' — с '+clock(v.сек)
      }));
      return '<script type="application/ld+json">'+jsJson(obj)+'</script>';
    });
    return h;
  });
}

update('m/'+oldMarket+'.html', before => {
  const eol=before.includes('\r\n')?'\r\n':'\n';
  return ['<!doctype html>', '<html lang="ru"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>'+esc(market.название)+' | Атлас мест Юли и Димы</title>',
    '<link rel="canonical" href="https://yulya-dima.github.io/atlas/m/rynok-meklong.html">',
    '<meta http-equiv="refresh" content="0;url=rynok-meklong.html"></head>',
    '<body><main><h1>'+esc(market.название)+'</h1>',
    '<p>Оба обзора рынка собрали в одной карточке: <a href="rynok-meklong.html">открыть место</a>.</p>',
    '</main></body></html>',''].join(eol);
});
update('sitemap.xml',s => s.replace('<url><loc>https://yulya-dima.github.io/atlas/m/'+oldMarket+'.html</loc></url>',''));

function filterCityPoints(text, exclude) {
  return text.replace(/var t=(\[\[.*?\]\])(?=[,;])/g, (original, group) => {
    return /rynok-(?:meklong|na-relsah-mekhlong)|restoran-medalon|apteka-chikanu|ulitsa-gde-snimali-film-brilliantovaya-ruka/.test(group)
      ? 'var t='+jsJson(JSON.parse(group).filter(point => !exclude.has(point[3])))
      : original;
  });
}
const both = new Set([market.якорь,oldMarket]);
update('g/baku.html', h => filterCityPoints(h, new Set([...precisionReview].filter(s=>!exactPoint(bySlug.get(s))))).replace(/var t=(\[\[.*?\]\])(?=[,;])/g, (original, group) => {
  const p=bySlug.get('restoran-medalon');
  if (!p || !exactPoint(p)) return original;
  const points=JSON.parse(group), loc=[p.lat,p.lng,p.название,p.якорь];
  const i=points.findIndex(point=>point[3]===p.якорь);
  if(i>=0 && JSON.stringify(points[i])===JSON.stringify(loc)) return original;
  if(i<0) points.push(loc); else points[i]=loc;
  return 'var t='+jsJson(points);
}));
update('g/bangkok.html', source => {
  let h=source;
  const bangkok=places.filter(p=>p.гор==='Бангкок' && p.страна==='Таиланд');
  const rank = new Set(bangkok.flatMap(p=>p.видео.map(v=>v.id))).size;
  h=h.replace(/<a class="tile" href="\.\.\/m\/rynok-(?:meklong|na-relsah-mekhlong)\.html">[\s\S]*?<\/a>/g,'')
     .replace(/<li><a href="\.\.\/m\/rynok-(?:meklong|na-relsah-mekhlong)\.html">[\s\S]*?<\/a> <span class="muted">[^<]*<\/span><\/li>/g,'');
  h=filterCityPoints(h,both);
  h=h.replace(/53 мест/g,bangkok.length+' место')
    .replace(/Все места — 53/g,'Все места — '+bangkok.length)
    .replace(/из 27 роликов/g,'из '+rank+' роликов')
    .replace(/Рынки и магазины — 16/g,'Рынки и магазины — '+bangkok.filter(p=>p.папка==='Рынки и магазины').length)
    .replace(/С детьми — 10/g,'С детьми — '+bangkok.filter(p=>p.метки?.includes('с детьми')).length)
    .replace(/Бюджетно — 20/g,'Бюджетно — '+bangkok.filter(p=>p.бюджет==='дёшево').length)
    .replace(/<div class="stats"><span><b>53<\/b> мест<\/span><span><b>27<\/b> роликов<\/span><span><b>39<\/b> советуем<\/span><\/div>/,
      '<div class="stats"><span><b>'+bangkok.length+'</b> место</span><span><b>'+rank+'</b> роликов</span><span><b>'+
      bangkok.filter(p=>p.оценка==='советуем').length+'</b> советуем</span></div>');
  h=h.replace(geoScript, (whole,payload) => {
    if(!payload.includes('rynok-meklong.html')&&!payload.includes(oldMarket+'.html'))return whole;
    const groups=JSON.parse(payload);
    for(const block of groups) if(Array.isArray(block.itemListElement))block.itemListElement=block.itemListElement
      .filter(x=> ![...both].some(slug=>x.url?.endsWith('/'+slug+'.html'))).map((x,i)=>({...x,position:i+1}));
    return '<script type="application/ld+json">'+jsJson(groups)+'</script>';
  });
  return h;
});
for (const city of atlasCities) {
  const pins=geodata.cityMembers(places,city), moves=geodata.cityMoves(places,city);
  if(pins.length||moves.arrivals.length||moves.departures.length)update('g/'+city.слаг+'.html', h => geodata.reviewedLinks(geodata.cityHtml(h,places,city),[...pins,...moves.arrivals,...places.filter(p=>p.гор===city.имя&&p.страна===city.страна&&(p.источник_адреса||p.геопроверка?.unlocated)&&p.геопроверка)]));
}
for(const [id,p] of geodata.reviewedVideos(places)) update('v/'+id+'.html',h=>geodata.reviewedLinks(h,p));
for (const v of market.видео) {
  update('v/'+v.id+'.html', h => h.replaceAll('../m/'+oldMarket+'.html','../m/'+market.якорь+'.html')
    .replaceAll(oldMarketTitle,market.название).replaceAll(originalMarketTitle,market.название));
}

function write(file, after){
  const abs=path.join(root,file);
  if(fs.existsSync(abs)&&read(file)===after)return;
  if(!checkOnly)fs.writeFileSync(abs,after,'utf8');
  trackedChanges.push(file);
  modified++;
}
staticLinkPass({root,read,update,write,places});

console.log((checkOnly?'Out-of-sync files: ':'Updated static files: ')+modified);
if (checkOnly && modified) { console.log(trackedChanges.slice(0,20).join('\n')); process.exitCode=1; }
