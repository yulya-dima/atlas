'use strict';
const data=window.PATTAYA_PLACES||[];
const byId=Object.fromEntries(data.map(p=>[p.id,p]));
const ideas=[
 {id:'sea',tab:'Первый день',title:'Донгтан → Джомтьен → Ромпхо',desc:'Пешая прогулка у воды и ужин на рынке. Хороший маршрут, чтобы познакомиться с более спокойной частью города.',fact:'От пляжа к рынку. Остановки можно растянуть на полдня или весь день.',stops:[['plyazh-dongtan','Утро · прогулка в тени'],['plyazh-dzhomten','Днём · пляж и набережная'],['rynok-rompho','Вечер · уличная еда']]},
 {id:'hill',tab:'Виды и закат',title:'Прогулка по Пратамнаку',desc:'Тихие улицы, Большой Будда и ужин на ночном рынке. Панорамная смотровая и храм — две разные остановки.',fact:'На храмовом участке есть ступени; можно пропустить его и встретиться у рынка.',stops:[['smotrovaya-ploschadka-pratamnak','Сначала · панорама бухты'],['bolshoy-budda','Днём · храм и виды'],['nochnoy-rynok-pratamnak','Вечер · рынок']]},
 {id:'island',tab:'День на Ко Лане',title:'Бали Хай → пирс Таваен → пляж Тайай',desc:'Море начинается ещё перед посадкой. На острове можно выбрать один пляж вместо поездки по всем сразу.',fact:'Проверьте, на какой пирс приходит лодка, и узнайте время обратного рейса до выхода из порта.',stops:[['pirs-bali-hay','Утро · отправление с материка'],['pirs-tavaen-ko-lan','Прибытие · если ваш рейс идёт на Таваен'],['plyazh-tayay','Отдельная остановка · пляж Тайай']]},
 {id:'rain',tab:'Если пошёл дождь',title:'Терминал 21 и PADO',desc:'Две остановки под крышей: сначала еда и прогулка по тематическим этажам, затем отдельное посещение медиа-пространства.',fact:'У PADO платный вход. Цена из съёмки историческая; расписание и актуальный билет лучше проверить заранее.',stops:[['terminal-21','ТЦ и фудкорт'],['pado-media-art-speys','Медиа-арт и интерактивные залы']]}
];
const $=s=>document.querySelector(s);
const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const external=(href,label,classes='button dark-outline')=>'<a class="'+e(classes)+'" target="_blank" rel="noopener noreferrer" href="'+e(href)+'">'+e(label)+'</a>';
const real=window.PATTAYA_ROUTES||[];
const episodePlatforms={youtube:{label:'YouTube',hosts:['www.youtube.com','youtube.com','youtu.be']},rutube:{label:'RUTUBE',hosts:['rutube.ru','www.rutube.ru']},vk:{label:'VK Видео',hosts:['vkvideo.ru','www.vkvideo.ru','vk.com','www.vk.com']}};
const episodes=window.ATLAS_EPISODES||(window.PATTAYA_EPISODES||[]).map(v=>({...v,playlists:[v.season],links:{rutube:'https://rutube.ru/video/'+v.id+'/'},chapterSource:'rutube'}));
function episodePlatformURL(platform,raw){
 try{const u=new URL(raw);return u.protocol==='https:'&&episodePlatforms[platform]?.hosts.includes(u.hostname)?u:null;}catch{return null;}
}
function rutubeVideoKey(raw){
 const u=episodePlatformURL('rutube',raw);
 return u?.pathname.match(/^\/video\/([a-f0-9]{32})\/?$/i)?.[1]?.toLowerCase();
}
const episodeByRutube=new Map(episodes.map(v=>[rutubeVideoKey(v.links?.rutube),v]).filter(([id])=>id));
function routeReleaseLinks(route){
 const matched=episodeByRutube.get(rutubeVideoKey(route.video));
 const youtube=episodePlatformURL('youtube',matched?.links?.youtube);
 return youtube?external(youtube.href,'Смотреть весь выпуск · YouTube','button filled')+external(route.video,'RUTUBE'):external(route.video,'Смотреть весь выпуск','button filled');
}
function episodeChapterURL(platform,raw,seconds){
 const u=episodePlatformURL(platform,raw);
 if(!u||!Number.isInteger(seconds)||seconds<0)return null;
 if(seconds)u.searchParams.set('t',platform==='rutube'?String(seconds):seconds+'s');
 return u.href;
}
function episodeThumb(v){
 const thumb=v.thumbnail;
 if(thumb&&typeof thumb==='object'){
  const {src,x,y,cols,rows}=thumb;
  if(/^photos\/episode-sheet-\d+\.webp$/.test(src)&&[x,y,cols,rows].every(Number.isInteger)&&cols>0&&rows>0&&x>=0&&y>=0&&x<cols&&y<rows){
   const style='background-image:url('+src+');background-size:'+cols*100+'% '+rows*100+'%;background-position:'+(cols>1?x*100/(cols-1):0)+'% '+(rows>1?y*100/(rows-1):0)+'%';
   return '<span class="episode-thumb episode-thumb--sheet" aria-hidden="true" style="'+e(style)+'"></span>';
  }
 }
 const src=typeof thumb==='string'&&(/^(?:photos\/episode-[a-zA-Z0-9_-]+\.webp|https:\/\/pic\.rtbcdn\.ru\/video\/[a-zA-Z0-9_/.%~-]+)$/.test(thumb))?thumb:null;
 return '<span class="episode-thumb" aria-hidden="true">'+(src?'<img src="'+e(src)+'" alt="" width="320" height="180" loading="lazy" decoding="async" referrerpolicy="no-referrer">':'')+'</span>';
}
const routes=[...ideas,...real];
const countries=['Таиланд','Россия','Азербайджан','Вьетнам','Китай'];
const countrySub={'Таиланд':'Паттайя, Бангкок и острова','Россия':'Алтай, Байкал и Дальний Восток','Азербайджан':'Баку и Апшерон','Вьетнам':'Остров Фукуок','Китай':'Хэйхэ через Амур'};
const countWord=(n,w)=>n+' '+w[(n%100>=11&&n%100<=14)?2:n%10===1?0:n%10>=2&&n%10<=4?1:2];
function countryOptions(all='Все страны'){return '<option value="">'+all+'</option>'+countries.map(k=>'<option>'+k+'</option>').join('');}
const countryCover={'Таиланд':'photos/country-thailand-v2.webp','Россия':real.find(r=>r.country==='Россия')?.photo,'Азербайджан':'photos/country-azerbaijan.webp','Вьетнам':real.find(r=>r.country==='Вьетнам')?.photo,'Китай':real.find(r=>r.country==='Китай')?.photo};
const categories=['Все',...new Set(data.map(p=>p.category)),'Сохранённое'];
let routeMode=real.length?'real':'ideas',routeKind='',routeCountry='',placeLimit=18;
const norm=x=>String(x??'').normalize('NFC').toLocaleLowerCase('ru').replace(/ё/g,'е').trim();
const stamp=secs=>[Math.floor(secs/60),String(secs%60).padStart(2,'0')].join(':');
const matches=(q,s)=>norm(q).split(/\s+/).every(w=>norm(s).includes(w));
let category='Все', selectedRoute='sea';
let previousFocus=null,current=null;
const storage='pattaya-atlas-private-preview-saved';
let saved;
try{saved=new Set(JSON.parse(localStorage.getItem(storage)||'[]').filter(id=>byId[id]));}catch{saved=new Set();}
function saveIcon(p){const state=saved.has(p.id);return '<button type="button" class="save" data-save="'+e(p.id)+'" aria-label="'+e((state?'Убрать из сохранённых: ':'Сохранить: ')+p.name)+'" aria-pressed="'+state+'">'+(state?'♥':'♡')+'</button>';}
function save(p){if(saved.has(p.id))saved.delete(p.id);else saved.add(p.id);try{localStorage.setItem(storage,JSON.stringify([...saved]));}catch{};}
function showCards(){
 const query=$('#search').value, country=$('#place-country').value;
 const list=data.filter(p=>(category==='Все'||(category==='Сохранённое'?saved.has(p.id):p.category===category))&&(!country||country===p.country)&&matches(query,[p.name,p.en,p.city,p.tip].join(' ')));
 $('#categories').innerHTML=categories.map(t=>'<button type="button" data-cat="'+e(t)+'" aria-pressed="'+(t===category)+'">'+e(t)+(t==='Сохранённое'?' ('+saved.size+')':'')+'</button>').join('');
 $('#results').textContent=list.length?'Найдено: '+list.length:category==='Сохранённое'?'Здесь будут места, которые ты сохранишь.':'Ничего не нашлось. Попробуй другое название.';
 $('#places-more').hidden=list.length<=placeLimit;
 $('#cards').innerHTML=list.slice(0,placeLimit).map(p=>'<article class="card"><div class="cover">'+(p.photo?'<img src="'+e(p.photo)+'" loading="lazy" decoding="async" alt="Кадр из нашего выпуска: '+e(p.name)+'">':'')+'<span class="badge">'+e(p.category)+'</span></div><div class="info"><h3>'+e(p.name)+'</h3><p>'+e([p.city,p.en].filter(Boolean).join(' · ')||(p.ts?'Наше видео с '+p.ts:'Карточка из Атласа'))+'</p><div class="more"><button type="button" class="button filled" data-open="'+e(p.id)+'">Открыть место</button>'+saveIcon(p)+'</div></div></article>').join('')||(category==='Сохранённое'?'':'<div class="empty">Сбрось фильтр или попробуй «Джомтьен».</div>');
}
function showRoute(id=selectedRoute){
 const inCountry=real.filter(r=>!routeCountry||r.country===routeCountry);
 const choices=routeMode==='real'?inCountry.filter(r=>!routeKind||r.kind===routeKind):ideas;
 const route=choices.find(t=>t.id===id)||choices[0];if(!route)return;
 selectedRoute=route.id;
 const rc=$('#route-country'), kind=$('#route-kind'), select=$('#route-select');
 rc.hidden=routeMode==='ideas';rc.previousElementSibling.hidden=rc.hidden; rc.value=routeCountry;
 kind.hidden=routeMode==='ideas';kind.previousElementSibling.hidden=kind.hidden;
 kind.innerHTML='<option value="">Все направления</option>'+[...new Set(inCountry.map(r=>r.kind))].map(k=>'<option>'+e(k)+'</option>').join('');
 kind.value=routeKind;
 select.innerHTML=choices.map(r=>'<option value="'+e(r.id)+'">'+e(r.title)+'</option>').join('');select.value=route.id;
 for(const b of document.querySelectorAll('[data-route-mode]'))b.setAttribute('aria-pressed',String(b.dataset.routeMode===routeMode));
 $('#route-tabs').hidden=routeMode==='real';
 $('#route-tabs').innerHTML=ideas.map(t=>'<button type="button" id="route-'+e(t.id)+'" role="tab" data-route="'+e(t.id)+'" aria-controls="route-panel" aria-selected="'+(t.id===id)+'">'+e(t.tab)+'</button>').join('');
 const panel=$('#route-panel');if(routeMode==='real'){
  panel.removeAttribute('aria-labelledby');panel.setAttribute('role','region');panel.setAttribute('aria-label','Выбранная поездка');
  panel.innerHTML='<div>'+(route.photo?'<img class="route-cover" src="'+e(route.photo)+'" alt="Обложка нашего выпуска" decoding="async">':'')+'<p class="eyebrow">'+e([route.country,route.kind,route.season].filter(Boolean).join(' · '))+'</p><h3>'+e(route.title)+'</h3><div class="detail-actions">'+routeReleaseLinks(route)+(route.stops.some(([s])=>Number.isFinite(byId[s]?.lat)&&Number.isFinite(byId[s]?.lng))?'<button class="button dark-outline" type="button" data-route-map="'+e(route.id)+'">Остановки на карте</button>':'')+'</div></div><div>'+(route.stops.length?'<h4>Остановки в порядке выпуска</h4><ol class="stops">'+route.stops.map(([s,t,n],i)=>'<li class="stop"><button type="button" data-open="'+e(s)+'"><span class="step">'+(i+1)+'</span><span><strong>'+e(byId[s]?.name||t)+'</strong><small>Открыть место</small></span></button>'+(Number.isInteger(n)?external(route.video+(n?'?t='+n:''),'Видео · '+stamp(n)):'')+'</li>').join('')+'</ol>':'')+(route.moments.length?'<h4>Что посмотреть в выпуске</h4><ul class="moment-list">'+route.moments.map(([n,v])=>'<li>'+external(route.video+(n?'?t='+n:''),stamp(n)+' · '+v)+'</li>').join('')+'</ul>':'')+(!route.stops.length&&!route.moments.length?'<p>Подробности поездки в видео. Точки на карту не добавлены, пока не сверены.</p>':'')+'</div>';
  return;
 }
 panel.removeAttribute('aria-label');panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby','route-'+route.id);
 panel.innerHTML='<div><h3>'+e(route.title)+'</h3><p>'+e(route.desc)+'</p><p class="route-facts">'+e(route.fact)+'</p><button class="button dark-outline" type="button" data-route-map="'+e(route.id)+'">Показать остановки на карте</button></div><ol class="stops">'+route.stops.map(([s,t],i)=>'<li class="stop"><button type="button" data-open="'+e(s)+'"><span class="step">'+(i+1)+'</span><span><strong>'+e(byId[s].name)+'</strong><small>'+e(t)+'</small></span></button></li>').join('')+'</ol>';
}
const modal=$('#detail');
function fillDetail(p){
 $('#detail-content').innerHTML=(p.photo?'<img class="detail-img" src="'+e(p.photo)+'" alt="Кадр из нашего видео: '+e(p.name)+'">':'')+'<div class="detail-text"><p class="eyebrow">'+e([p.country,p.city,p.category].filter(Boolean).join(' · '))+'</p><h2 id="detail-title">'+e(p.name)+'</h2><p>'+e(p.tip)+'</p>'+(p.price?'<p class="price">'+e(p.price)+'</p>':'')+(p.video.length?'<div class="detail-section"><h3>Смотреть этот момент · '+e(p.ts)+'</h3><div class="detail-actions">'+p.video.map(v=>external(v.href,v.name,v.name==='YouTube'?'button filled':undefined)).join('')+'</div></div>':'<p class="footnote">Для этого места пока нет видео.</p>')+'<div class="detail-actions">'+(p.location?external(p.location,'Маршрут в Google Maps'):'')+external(p.atlas,'Весь обзор в Атласе')+saveIcon(p)+'</div><p class="footnote">'+(p.photo?'Фото: из нашего выпуска. ':'')+((p.mappedExact??p.exact)?'Метка взята из нашего Атласа.':Number.isFinite(p.lat)&&Number.isFinite(p.lng)?'Это ориентир по району, не точный адрес.':'Точка для навигации пока не подтверждена.')+'</p></div>';
}
function openPlace(id){const p=byId[id];if(!p)return; previousFocus=document.activeElement;current=p;fillDetail(p);if(!modal.open)modal.showModal();modal.querySelector('.close').focus();}
modal.addEventListener('close',()=>{current=null;if(previousFocus?.isConnected)previousFocus.focus();});
modal.querySelector('.close').addEventListener('click',()=>modal.close());
modal.addEventListener('click',event=>{if(event.target===modal)modal.close();});
document.addEventListener('click',event=>{
 const target=event.target.closest('button');
 if(!target)return;
 if(target.dataset.country){pickCountry(target.dataset.country);return;}
 if(target.dataset.open){openPlace(target.dataset.open);return;}
 if(target.dataset.cat){category=target.dataset.cat;placeLimit=18;showCards();[...document.querySelectorAll('[data-cat]')].find(x=>x.dataset.cat===category)?.focus();return;}
 if(target.dataset.save){
  const id=target.dataset.save;save(byId[id]);showCards();
  if(current){fillDetail(current);modal.querySelector('[data-save]')?.focus();}
  else [...document.querySelectorAll('[data-save]')].find(x=>x.dataset.save===id)?.focus();return;
 }
 if(target.dataset.routeMode){routeMode=target.dataset.routeMode;showRoute();return;}
 if(target.dataset.route){showRoute(target.dataset.route);document.getElementById('route-'+selectedRoute)?.focus();return;}
 if(target.dataset.routeMap){$('#map-filter').value=target.dataset.routeMap;renderMap();document.querySelector('#map').scrollIntoView();$('#map-filter').focus({preventScroll:true});}
});
$('#route-tabs').addEventListener('keydown',ev=>{
 const i=ideas.findIndex(r=>r.id===selectedRoute);
 const k=ev.key==='ArrowRight'?(i+1)%ideas.length:ev.key==='ArrowLeft'?(i-1+ideas.length)%ideas.length:ev.key==='Home'?0:ev.key==='End'?ideas.length-1:-1;
 if(k>=0){ev.preventDefault();showRoute(ideas[k].id);document.getElementById('route-'+selectedRoute)?.focus();}
});
for(const qs of ['#route-country','#place-country','#episode-country'])$(qs).innerHTML=countryOptions();
function pickCountry(c){
 routeMode='real';routeCountry=c;routeKind='';selectedRoute='';
 $('#route-country').value=c;$('#place-country').value=c;$('#episode-country').value=c;$('#episode-season').value='';
 category='Все';placeLimit=18;episodeLimit=12;syncSeasons();showRoute();showCards();showEpisodes();
 $('#map-filter').value='country:'+c;if(map)renderMap();
 $('#routes').scrollIntoView();$('#route-country').focus({preventScroll:true});
}
$('#country-covers').innerHTML=countries.map(c=>{
 const places=data.filter(p=>p.country===c).length, trips=real.filter(r=>r.country===c).length;
 return '<button class="country-cover" data-country="'+e(c)+'" type="button"><span class="country-cover__media">'+(countryCover[c]?'<img src="'+e(countryCover[c])+'" alt="" loading="lazy">':'')+'</span><span class="country-cover__caption"><strong>'+e(c)+'</strong><small>'+e(countrySub[c])+'</small><small>'+countWord(places,['место','места','мест'])+' · '+countWord(trips,['поездка','поездки','поездок'])+'</small></span></button>';
}).join('');
$('#route-country').addEventListener('change',ev=>{routeCountry=ev.target.value;routeKind='';showRoute();});
$('#place-country').addEventListener('change',()=>{placeLimit=18;showCards();});
$('#places-more').addEventListener('click',()=>{placeLimit+=18;showCards();});
document.addEventListener('error',ev=>{const img=ev.target;if(img instanceof HTMLImageElement&&img.closest('.card,.detail-img,.country-cover,.route-panel,.episode-thumb'))img.hidden=true;},true);
$('#route-kind').addEventListener('change',ev=>{routeKind=ev.target.value;showRoute();});
$('#route-select').addEventListener('change',ev=>showRoute(ev.target.value));
$('#route-count').textContent=countWord(real.length,['маршрут','маршрута','маршрутов']);
let episodeLimit=12;
function episodeChapterGroups(v){
 return (v.chapterSets||[{source:v.chapterSource,chapters:v.chapters}]).map(({source,chapters})=>{
   const href=v.links?.[source];
   return {source,href,chapters:(chapters||[]).filter(([t])=>episodeChapterURL(source,href,t))};
 }).filter(g=>g.chapters.length);
}
function showEpisodes(){
 const query=$('#episode-search').value, playlist=$('#episode-season').value,country=$('#episode-country').value;
 const found=episodes.filter(v=>(!country||v.countries.includes(country))&&(!playlist||v.playlists.includes(playlist))&&matches(query,v.title+' '+episodeChapterGroups(v).flatMap(g=>g.chapters.map(r=>r[1])).join(' ')));
 $('#episode-results').textContent='Найдено: '+found.length+' из '+episodes.length+' выпусков';
 $('#episode-list').innerHTML=found.slice(0,episodeLimit).map(v=>{
   const platforms=Object.keys(episodePlatforms).map(k=>[k,episodePlatformURL(k,v.links?.[k])]).filter(([,u])=>u);
   const chapterGroups=episodeChapterGroups(v);
   return '<article class="episode-card"><div class="episode-card__top"><h3>'+e(v.title)+'</h3>'+episodeThumb(v)+'</div>'+
    (platforms.length?'<div class="episode-card__links" role="group" aria-label="Где смотреть выпуск">'+platforms.map(([k,u],i)=>'<a class="button '+(i?'dark-outline':'filled')+'" href="'+e(u.href)+'" target="_blank" rel="noopener noreferrer" aria-label="'+e('Смотреть «'+v.title+'» на '+episodePlatforms[k].label)+'">'+e(episodePlatforms[k].label)+'</a>').join('')+'</div>':'')+
    chapterGroups.map(({source,href,chapters})=>{
     const matched=query?chapters.filter(r=>matches(query,r[1])):[];
     return '<details'+(matched.length?' open':'')+'><summary>Таймкоды ('+chapters.length+') · '+e(episodePlatforms[source].label)+'</summary><ul class="moment-list">'+(matched.length?matched:chapters).map(([t,n])=>'<li>'+external(episodeChapterURL(source,href,t),stamp(t)+' · '+n)+'</li>').join('')+'</ul></details>';
    }).join('')+'</article>';
 }).join('');
 $('#episode-more').hidden=found.length<=episodeLimit;
}
function syncSeasons(){
 const c=$('#episode-country').value, selected=$('#episode-season').value;
 const options=[...new Set(episodes.filter(v=>!c||v.countries.includes(c)).flatMap(v=>v.playlists))];
 $('#episode-season').innerHTML='<option value="">Все плейлисты</option>'+options.map(y=>'<option>'+e(y)+'</option>').join('');
 if(options.includes(selected))$('#episode-season').value=selected;
}
syncSeasons();
$('#episode-country').addEventListener('change',()=>{episodeLimit=12;syncSeasons();showEpisodes();});
$('#episode-search').addEventListener('input',()=>{episodeLimit=12;showEpisodes();});
$('#episode-season').addEventListener('change',()=>{episodeLimit=12;showEpisodes();});
$('#episode-more').addEventListener('click',()=>{episodeLimit+=12;showEpisodes();});
showEpisodes();
$('#search').addEventListener('input',()=>{placeLimit=18;showCards();});
$('#place-count').textContent=data.length+' мест';
$('#map-filter').innerHTML='<option value="all">Все места</option>'+countries.map(c=>'<option value="country:'+e(c)+'">'+e(c)+'</option>').join('')+routes.filter(t=>t.stops.some(([id])=>Number.isFinite(byId[id]?.lat)&&Number.isFinite(byId[id]?.lng))).map(t=>'<option value="'+e(t.id)+'">'+e(t.tab||t.title)+'</option>').join('');
let map, pins, tiles;
function renderMap(){
 const choice=$('#map-filter').value;const route=routes.find(r=>r.id===choice);
 const points=(route?route.stops.map(([id])=>byId[id]):choice.startsWith('country:')?data.filter(p=>p.country===choice.slice(8)):data).filter(p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lng));
 if(!window.L){$('#places-map').innerHTML='<p>Карта не загрузилась. Открой точку через «Маршрут в Google Maps» в карточке места.</p>';return;}
 if(!map){
  map=L.map('places-map',{scrollWheelZoom:false}).setView([12.93,100.878],12);
  tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
  let warned=false;tiles.on('tileerror',()=>{if(warned)return;warned=true;$('.map-note').textContent='Если подложка недоступна, маркеры и ссылки на навигацию в карточках всё равно работают.';});
  pins=L.layerGroup().addTo(map);
 }
 pins.clearLayers();
 for(const p of points){
  const icon=L.divIcon({className:'custom',html:'<div class="pin'+((p.mappedExact??p.exact)?'':' approx')+'" data-category="'+e(p.category)+'" style="width:16px;height:16px"></div>',iconSize:[16,16]});
  const m=L.marker([p.lat,p.lng],{icon,title:p.name,alt:p.name}).addTo(pins);
  m.bindPopup('<strong>'+e(p.name)+'</strong>'+((p.mappedExact??p.exact)?'':'<br>Ориентир по району')+'<br><button data-open="'+e(p.id)+'" class="popup-button" type="button">Открыть место</button>');
 }
 if(points.length>1)map.fitBounds(points.map(p=>[p.lat,p.lng]),{padding:[28,28],maxZoom:15});
 else if(points.length===1)map.setView([points[0].lat,points[0].lng],15);
}
$('#map-filter').addEventListener('change',renderMap);
if('IntersectionObserver' in window){
 const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){renderMap();io.disconnect();}},{rootMargin:'160px'});
 io.observe($('#places-map'));
}else renderMap();
function initialRoute(){
 const key=new URLSearchParams(location.search).get('route')||'';
 const route=routes.find(item=>item.id===key);
 if(!route){showRoute();return;}
 routeMode=route.country?'real':'ideas';routeCountry=route.country||'';routeKind='';
 showRoute(route.id);
}
initialRoute();showCards();
