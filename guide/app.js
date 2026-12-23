'use strict';
const data=(window.PATTAYA_PLACES||[]).map(p=>{const s=window.ATLAS_PLACE_STORIES?.[p.id];return (s?.private||s?.restricted)?({...p,lat:null,lng:null,location:'',exact:false,mappedExact:false,photo:'',atlas:'',video:[]}):p;});
const byId=Object.fromEntries(data.map(p=>[p.id,p]));
const geoFor=p=>window.ATLAS_GUIDE_GEO?.[p.id]||['Регион уточняется',p.city||'Место уточняется',p.country];
const districtIncludes=(l,city)=>l===city||l.startsWith(city+' · ');
const geographicMatch=(p,c='',r='',l='')=>{const [region,locality,country]=geoFor(p);return (!c||c===country)&&(!r||r===region)&&(!l||districtIncludes(locality,l));};
const placeGeo=p=>[...new Set(geoFor(p).slice(0,2).reverse())].join(' · ');
const optionsOf=(field,items,blank)=>{
 const old=field.value;
 field.innerHTML='<option value="">'+e(blank)+'</option>'+items.map(x=>'<option>'+e(x)+'</option>').join('');
 if(items.includes(old))field.value=old;
};
const sortGeo=x=>[...new Set(x)].sort((a,b)=>a.localeCompare(b,'ru'));
function regionOptions(){
 const c=$('#place-country').value;
 const field=$('#place-region');
 optionsOf(field,sortGeo(data.filter(p=>geographicMatch(p,c)).map(p=>geoFor(p)[0])),'Все регионы');
}
function placeScopeLabel(){return [$('#place-country').value,$('#place-region').value,$('#place-city').value].filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).join(' → ');}
function chosenGeo(){return [$('#place-country').value,$('#place-region').value,$('#place-city').value];}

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
const vkChannelURL='https://vkvideo.ru/@uliia_dima';
function rutubeVideoKey(raw){
 const u=episodePlatformURL('rutube',raw);
 return u?.pathname.match(/^\/video\/([a-f0-9]{32})\/?$/i)?.[1]?.toLowerCase();
}
function youtubeVideoKey(raw){
 const u=episodePlatformURL('youtube',raw);
 if(!u)return '';
 const id=u.hostname==='youtu.be'?u.pathname.slice(1).replace(/\/$/,''):u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{11})\/?$/)?.[1];
 return /^[A-Za-z0-9_-]{11}$/.test(id||'')?id:'';
}
function fullVkEpisode(raw){
 const u=episodePlatformURL('vk',raw);
 const id=u?.pathname.match(/^\/video(-?\d+_\d+)\/?$/)?.[1];
 return id?'https://vkvideo.ru/video'+id:'';
}
const episodeByRutube=new Map(episodes.map(v=>[rutubeVideoKey(v.links?.rutube),v]).filter(([id])=>id));
const episodeByYouTube=new Map(episodes.map(v=>[youtubeVideoKey(v.links?.youtube),v]).filter(([id])=>id));
function vkChannelLink(){return external(vkChannelURL,'Канал в VK Видео');}
function vkStoryCopy(links){
 const fromYouTube=new Set(),fromRutube=new Set();
 for(const [,url] of links){
  const y=episodeByYouTube.get(youtubeVideoKey(url)), r=episodeByRutube.get(rutubeVideoKey(url));
  if(y)fromYouTube.add(y);
  if(r)fromRutube.add(r);
 }
 // A canonical YouTube ID relates to the title in the article. If alternative
 // legacy links disagree, do not add another platform to an ambiguous group.
 const matches=new Set([...fromYouTube,...fromRutube]);
 if(matches.size!==1)return '';
 return fullVkEpisode([...matches][0].links?.vk);
}
function routeReleaseLinks(route){
 const matched=episodeByRutube.get(rutubeVideoKey(route.video));
 const youtube=episodePlatformURL('youtube',matched?.links?.youtube);
 const vk=fullVkEpisode(matched?.links?.vk);
 const primary=youtube?external(youtube.href,'Смотреть весь выпуск · YouTube','button filled')+external(route.video,'RUTUBE'):external(route.video,'Смотреть весь выпуск','button filled');
 return primary+(vk?external(vk,'VK Видео · весь выпуск'):vkChannelLink());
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
const countryCover={'Таиланд':'photos/country-thailand-v3.webp','Россия':'photos/country-russia-v2.webp','Азербайджан':'photos/country-azerbaijan-v2.webp','Вьетнам':'photos/country-vietnam-v2.webp','Китай':real.find(r=>r.country==='Китай')?.photo};
const categories=['Все',...new Set(data.map(p=>p.category)),'Сохранённое'];
let routeMode=real.length?'real':'ideas',routeKind='',routeCountry='',placeLimit=12;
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
const storyPlaceData=window.ATLAS_PLACE_STORIES||{};
const storyParam=new URLSearchParams(location.search).get('place')||'';
const ownTransferPattaya='https://yulya-dima.github.io/atlas/tuktuk/';
const PLACE_BATCH=12;
function updateSelectReadouts(){
 for(const control of document.querySelectorAll('.guide-select select')){
  const text=control.selectedOptions[0]?.textContent?.trim()||'';
  const display=control.parentElement.querySelector('.guide-select-label');
  if(display&&display.textContent!==text)display.textContent=text;
 }
}
function initSelectReadouts(){
 for(const control of document.querySelectorAll('.filter-field select')){
  if(control.closest('.guide-select'))continue;
  const wrapper=document.createElement('span'), display=document.createElement('span');
  wrapper.className='guide-select';display.className='guide-select-label';
  display.setAttribute('aria-hidden','true');
  control.replaceWith(wrapper);wrapper.append(control,display);
  control.addEventListener('change',updateSelectReadouts);
 }
 updateSelectReadouts();
}
const storyPriority=['plyazh-dzhomten','terminal-21','pirs-bali-hay','ostrov-ko-lan','devichya-bashnya','geyzernoe-ozero','samaya-dlinnaya-kanatnaya-doroga','plyazh-dongtan'];
const storyRank=new Map(storyPriority.map((id,i)=>[id,i]));
const storyOrder=[...data].sort((a,b)=>(storyRank.get(a.id)??1000)-(storyRank.get(b.id)??1000));
const discoveryThemes=[
 ['sights','Что посмотреть','Достопримечательности, виды и занятия',['Виды','Под крышей','Места и занятия','Культура']],
 ['food','Где поесть','Кафе, рынки и блюда',['Еда']],
 ['nature','Пляжи и природа','От моря до гор',['Пляжи','Природа и пляжи']],
 ['stay','Где жить','Отели и ночлег в дороге',['Ночлег']],
 ['transport','Транспорт','Пирсы, аэропорты и переезды',['Транспорт']],
 ['trips','Наши поездки','Маршруты из наших выпусков',['Поездки']]
];
const regionIntro={
 'Таиланд':'Пляжи и рынки Паттайи, прогулки по Бангкоку и поездки на острова. Выберите город или район, если уже знаете, куда едете.',
 'Россия':'Алтай, Байкал и Дальний Восток: остановки из наших поездок на автодоме и прогулок по городам.',
 'Азербайджан':'Баку, его Старый город и выезды за пределы столицы. Отдельно собрали места для прогулок, еду и ночлег.',
 'Вьетнам':'Наши поездки по Фукуоку: юг острова, пляжи и северные остановки. Можно выбирать по теме.',
 'Китай':'Хэйхэ — прогулки, еда и остановки из нашей поездки через Амур. Перед переправой проверяйте действующее расписание.'
};
const featuredPlaces={
 '':['plyazh-dzhomten','geyzernoe-ozero','staryy-gorod-icherisheher','samaya-dlinnaya-kanatnaya-doroga'],
 'Таиланд':['plyazh-dzhomten','terminal-21','pirs-bali-hay'],
 'Россия':['geyzernoe-ozero','chemalskaya-ges','mayak-takarevskogo'],
 'Азербайджан':['staryy-gorod-icherisheher','muzey-kovrov','karamelnye-gory'],
 'Вьетнам':['samaya-dlinnaya-kanatnaya-doroga','sunset-town','winpearl-safari'],
 'Китай':['gorodskoy-park','huafu','kafe-s-samoy-vkusnoy-pekinskoy-utkoy']
};
const guideParams=new URLSearchParams(location.search);
let storyTheme='';
function filterParams(){
 const s=new URLSearchParams();
 for(const [key,value] of [['country',$('#place-country').value],['region',$('#place-region').value],['city',$('#place-city').value],['theme',storyTheme],['type',$('#place-category').value],['q',$('#search').value.trim().slice(0,160)],['saved',category==='Сохранённое'?'1':'']])if(value)s.set(key,value);
 return s;
}
function listHref(){const qs=filterParams().toString();return './'+(qs?'?'+qs:'')+'#place-list';}
function storyHref(id){
 const s=new URLSearchParams({place:id});
 for(const [k,v] of filterParams())s.set(k,v);
 return '?'+s.toString()+'#place-'+encodeURIComponent(id);
}
function setPlaceFilterURL(anchor='#place-list'){
 const s=filterParams();
 const existingRoute=guideParams.get('route'); if(existingRoute)s.set('route',existingRoute);
 const next=s.toString();
 history.replaceState(history.state,'',location.pathname+(next?'?'+next:'')+(anchor||location.hash||'#place-list'));
}
function cityOptions(){
 const [c,r]=chosenGeo();
 const field=$('#place-city');
 const labels=data.filter(p=>geographicMatch(p,c,r)).flatMap(p=>{const l=geoFor(p)[1];return /^(Владивосток|Находка|Паттайя|Саттахип|Си-Рача|Баку|Фукуок|Хэйхэ) · /u.test(l)?[l.split(' · ')[0],l]:[l];});
 optionsOf(field,sortGeo(labels),'Все населённые пункты');
}
const displayTypes={
 'terminal-21':'Торговые центры','torgovyy-tsentr-siam-paragon':'Торговые центры','tsentral-pattayya':'Торговые центры','torgovyy-tsentr-icon-siam':'Торговые центры',
 'pado-media-art-speys':'Музеи и выставки','huafu':'Торговые центры','rynok-moreproduktov':'Рынки','nochnoy-rynok-heyhe':'Рынки',
 'makashnitsa-2':'Рынки','nochnoy-rynok-edy':'Рынки','gorodskoy-park':'Парки и прогулки','ulitsa-turisticheskaya':'Парки и прогулки',
 'massazhnyy-salon-2':'Услуги','parom-do-heyhe':'Пирсы и переправы'
};
function publicPlaceType(p){
 if(displayTypes[p.id])return displayTypes[p.id];
 const name=p.name.toLocaleLowerCase('ru').replace(/^[«"„]+/,'');
 if(/^(?:торгов(?:ый|о-развлекательный) центр|тц\s|трдц\s)|\(торговый центр\)/i.test(name))return 'Торговые центры';
 if(/^(?:музей|галерея|выставочн)/i.test(name))return 'Музеи и выставки';
 if(/^(?:(?:ночной|утренний|дневной|рыбный|воскресный|субботний|продовольственный|плавучий|центральный|китайский|русский|зеленый|зелёный)\s+)?(?:рынок|базар|ярмарка)(?:\s|$)/i.test(name))return 'Рынки';
 if(p.category==='Под крышей')return 'Развлечения';
 if(p.category==='Виды')return 'Смотровые и виды';
 return p.category;
}
function themeMatches(p, key=storyTheme){
 const theme=discoveryThemes.find(([id])=>id===key);
 return !theme||theme[3].includes(p.category);
}
function typeOptions(){
 const f=$('#place-category'),old=f.value,scope=chosenGeo();
 const within=data.filter(p=>geographicMatch(p,...scope));
 if(storyTheme&&!within.some(p=>themeMatches(p)))storyTheme='';
 const types=[...new Set(within.filter(p=>themeMatches(p)).map(publicPlaceType).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru'));
 f.innerHTML='<option value="">Все типы</option>'+types.map(t=>'<option>'+e(t)+'</option>').join('');
 if(types.includes(old))f.value=old;
 f.closest('.filter-field').hidden=types.length===0;
 updateSelectReadouts();
}
function restorePlaceFilters(){
 const c=guideParams.get('country'),region=guideParams.get('region'),city=guideParams.get('city'),theme=guideParams.get('theme'),type=guideParams.get('type');
 if(countries.includes(c))$('#place-country').value=c;
 regionOptions();
 if([...$('#place-region').options].some(o=>o.value===region))$('#place-region').value=region;
 cityOptions();
 if([...$('#place-city').options].some(o=>o.value===city))$('#place-city').value=city;
 else if(city){const legacy=[...$('#place-city').options].filter(o=>o.value.endsWith(' · '+city));if(legacy.length===1)$('#place-city').value=legacy[0].value;}
 if(discoveryThemes.some(([k])=>k===theme))storyTheme=theme;
 typeOptions();
 if([...$('#place-category').options].some(o=>o.value===type))$('#place-category').value=type;
 $('#search').value=(guideParams.get('q')||'').slice(0,160);
 if(guideParams.get('saved')==='1')category='Сохранённое';
}
function previewStory(p,selected=false){
 const s=storyPlaceData[p.id]||{};
 const isTimeOrPrice=t=>/\d\s*(?:₽|฿|₫|₼|¥|\$|руб|бат|донг|юан|манат|доллар)|\d{1,2}:\d{2}|вход\s+бесплат|работа(?:ет|ют)\s+(?:до|с\s+\d|ежедневно)|откры(?:то|вается|т)\s+(?:с\s+\d|до|ежедневно)|последн[иы]й\s+рейс/i.test(t);
 const lines=placeLead(p,s).flatMap(t=>t.split(/(?<=[.!?…])\s+(?=[А-ЯЁA-Z«])/));
 const lead=lines.find(t=>t.length>=30&&!isTimeOrPrice(t))||'Что мы увидели и как спланировать посещение — в отдельной статье.';
 const short=lead.length>145?lead.slice(0,143).replace(/\s+\S*$/,'').replace(/(?:\s+(?:в|во|с|со|у|к|и|на|по|от|до|за|для|а))+$/i,'').replace(/[,;:–—-]+$/,'')+'…':lead;
 const photo=p.photo&&!s.private&&!s.restricted?'<div class="place-preview-photo"><img loading="lazy" decoding="async" src="'+e(p.photo)+'" alt=""></div>':'';
 const meta=[...new Set([placeGeo(p),publicPlaceType(p)].filter(Boolean))].join(' · ');
 if(selected)return '<article class="place-preview featured'+(photo?' with-cover':'')+'">'+photo+'<div class="place-preview-copy"><p class="place-preview-meta">'+e(meta)+'</p><h4><a href="'+e(storyHref(p.id))+'">'+e(p.name)+' <span aria-hidden="true">→</span></a></h4></div></article>';

 return '<article class="place-preview'+(photo?' with-cover':'')+(selected?' featured':'')+'">'+photo+'<div class="place-preview-copy"><p class="place-preview-meta">'+e(meta)+'</p><h4><a href="'+e(storyHref(p.id))+'">'+e(p.name)+'</a></h4><p>'+e(short)+'</p><div class="place-preview-actions"><a class="place-preview-link" href="'+e(storyHref(p.id))+'" aria-label="'+e('Читать: '+p.name)+'">Читать о месте <span aria-hidden="true">→</span></a>'+saveIcon(p)+'</div></div></article>';
}
function routesForScope(c,region,city){return real.filter(r=>!region&&!city?(!c||r.country===c):r.stops.some(([id])=>byId[id]&&geographicMatch(byId[id],c,region,city)));}
function placeDiscovery(list,c,city){
 const selected=c||'',region=$('#place-region').value;
 const inCountry=data.filter(p=>geographicMatch(p,selected));
 const inRegion=inCountry.filter(p=>geographicMatch(p,selected,region));
 const scoped=inRegion.filter(p=>geographicMatch(p,selected,region,city));
 const regionCounts=new Map(),counts=new Map();
 for(const p of inCountry){const r=geoFor(p)[0];regionCounts.set(r,(regionCounts.get(r)||0)+1);}
 for(const o of $('#place-city').options){if(o.value)counts.set(o.value,inRegion.filter(p=>geographicMatch(p,selected,region,o.value)).length);}
 const regionalChips=selected&&!region?'<div class="place-destination-strip"><strong>Регионы</strong><div class="place-chips">'+[...regionCounts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'ru')).map(([label,n])=>'<button class="place-destination" type="button" data-story-region="'+e(label)+'">'+e(label)+' <span>'+n+'</span></button>').join('')+'</div></div>':region?'<div class="place-destination-strip"><button class="place-destination" type="button" data-story-region="">← Все регионы</button></div>':'';
 const cities=Array.from(counts).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'ru'));
 const cityBtn=([label,n])=>'<button class="place-destination" type="button" data-story-city="'+e(label)+'" aria-pressed="'+(label===city)+'">'+e(label)+' <span>'+n+'</span></button>';
 const cityButtons=cities.slice(0,5).map(cityBtn).join('');
 let more=cities.slice(5);
 const hasRoutes=routesForScope(selected,region,city).length>0;
 const topics=discoveryThemes.map(([key,label,desc,cats])=>{
  if(key==='trips')return hasRoutes?'<a class="place-topic" href="#routes" data-guide-trip><strong>'+e(label)+' →</strong><span>'+e(desc)+'</span></a>':'';
  const n=scoped.filter(p=>cats.includes(p.category)).length;
  return n?'<button type="button" class="place-topic" data-story-theme="'+e(key)+'" aria-pressed="'+(storyTheme===key)+'"><strong>'+e(label)+'</strong><span>'+e(desc)+'</span></button>':'';
 }).join('');
 const tray=$('#place-discovery');
 const active=tray.contains(document.activeElement)?document.activeElement:null;
 const loc=c&&region?'<div class="place-destination-strip"><strong>Города и районы</strong><div class="place-chips">'+(city?'<button class="place-destination" type="button" data-story-city="">Все города</button>':'')+cityButtons+'</div>'+(more.length?'<details class="place-more-cities"'+(more.some(([x])=>x===city)?' open':'')+'><summary>Ещё города и районы ('+more.length+')</summary><div class="place-chips">'+more.map(cityBtn).join('')+'</div></details>':'')+'</div>':'';
 tray.innerHTML='<div class="place-discovery-head"><div><p class="eyebrow">Оглавление путеводителя</p><h3>'+e(placeScopeLabel()||'Выберите, с чего начать')+'</h3><p>'+e(regionIntro[c]||'Можно выбрать одну из пяти стран выше, найти место по теме или сразу открыть список.')+'</p></div><div class="place-jumps"><a href="#place-list">Все места ↓</a>' +'<a href="#episodes">Видеоархив ↓</a></div></div>'+regionalChips+loc+'<div class="place-topic-grid" aria-label="Темы путеводителя">'+topics+'</div>';
 if(active?.dataset.storyCity!==undefined)[...tray.querySelectorAll('[data-story-city]')].find(x=>x.dataset.storyCity===active.dataset.storyCity)?.focus({preventScroll:true});
 if(active?.dataset.storyTheme)[...tray.querySelectorAll('[data-story-theme]')].find(x=>x.dataset.storyTheme===active.dataset.storyTheme)?.focus({preventScroll:true});
 const starters=$('#place-starters');
 const isFiltered=region||city||storyTheme||$('#place-category').value||$('#search').value.trim()||category==='Сохранённое';
 const seeds=(featuredPlaces[selected]||[]).map(id=>byId[id]).filter(p=>p&&p.video.length&&storyPlaceData[p.id]?.body?.length&&(p.mappedExact||storyPlaceData[p.id].src)&&!['archive','area'].includes(storyPlaceData[p.id].mode));
 starters.hidden=!!isFiltered||!seeds.length;
 starters.innerHTML=starters.hidden?'':'<div class="place-list-heading"><h3>С чего начать</h3><p>Несколько мест из наших поездок, чтобы познакомиться с направлением.</p></div><div class="place-featured">'+seeds.map(p=>previewStory(p,true)).join('')+'</div>';
 const ctrl=$('#place-list-controls'),focusSaved=document.activeElement?.dataset.storySaved!==undefined;
 const hasFilters=selected||isFiltered;
 ctrl.innerHTML='<button class="button dark-outline" type="button" data-story-saved aria-pressed="'+(category==='Сохранённое')+'">Сохранённое ('+saved.size+')</button>'+(hasFilters?'<button class="place-clear" data-story-clear type="button">Сбросить фильтры</button>':'');
 if(focusSaved)ctrl.querySelector('[data-story-saved]')?.focus({preventScroll:true});
}
function focusPlaceList(){
 $('#place-list').scrollIntoView();
 $('#place-list h3').setAttribute('tabindex','-1');
 $('#place-list h3').focus({preventScroll:true});
}
const tripNotes={
 urban:'Если вы уже рядом, проверьте пеший путь до входа. Из другого района сравните городской транспорт и такси; карта не всегда учитывает местные маршрутки. При поездке на машине проверьте, где можно остановиться.',
 auto:'Если вы поблизости, проверьте, есть ли удобный пеший подход. Из другого района проще сравнить такси и машину; общественный транспорт проверяйте отдельно, если есть подходящая остановка.',
 road:'Сначала проверьте подъезд и состояние дороги. На машине или такси удобнее ехать до общедоступной точки; если собираетесь без машины, уточните местный автобус или трансфер заранее. Последний участок может быть пешим.',
 hill:'До подхода к холму — пешком из соседнего района или на такси до разрешённой точки высадки. Дальше может потребоваться подъём пешком; не планируйте высадку там, где подъезда нет.',
 oldTown:'Оставьте автомобиль или такси у доступного входа в Старый город; по историческим улицам удобнее идти пешком. Для поездки из другого района проверьте городской транспорт.',
 pier:'Сначала доберитесь до берегового входа. Дальше к посадке идут пешком. Название причала, время отправления и обратный рейс проверьте у перевозчика.',
 island:'Сначала нужна переправа с материка, затем отдельный путь от причала. Не стройте единый автомобильный маршрут через воду; уточняйте, как добраться от причала, до посадки.',
 water:'Маршрут планируют в два этапа: до подтверждённого пирса, затем по воде, если так добираются к этому месту. Уточните перевозчика, остановку и обратный рейс. Не заказывайте машину к точке через воду.',
 cable:'Сначала выясните, где находится нижняя станция и доедьте именно до неё. После высадки проверьте часы работы и подход к посадке. Не направляйте машину на верхнюю станцию или через воду.',
 park:'На машине планируйте доехать только до официального входа или парковки. Дальше проверьте тропу и время пешего участка; не стройте автопуть к воде, смотровой или перевалу на глаз.',
 area:'Точный вход не подтверждён. Ниже только ориентир по городу или району, не адрес для такси. Сверьте название, вывеску и ближайший публичный ориентир перед поездкой.',
 city:'Здесь рассказываем о городе в целом. Ищите на карте тот общественный объект, который хотите посетить; открытого точного адреса для этой статьи нет.',
 'map-only':'На карте подтверждён ориентир или здание, но не посадка и не вход. Сверьте окончание пути по указателям и не заказывайте машину прямо к этой метке.',
 archive:'Это заметка о прошлом посещении. Перед поездкой нужно проверить, действует ли место в прежнем виде; точный маршрут из этой статьи не предлагаем.',
 china:'Попросите отель или хозяина заведения написать публичное название и адрес по-китайски. В Хэйхэ проще искать их в Amap или Baidu Maps; кнопки с непроверенными координатами и точкой посадки не даём.'
};
function mapMode(p,s){
 if(s.restricted)return 'archive';
 if(s.mode==='old-town')return 'oldTown';
 if(s.mode==='island-pier')return 'island';
 return s.mode||'area';
}
function namedArea(p){
 const [region,locality,country]=geoFor(p);
 return [...new Set([...locality.split(' · ').reverse(),region,country])].filter(x=>!x.includes('уточняется')).join(', ');
}
function storyDirectionURL(p,kind){
 const dest=encodeURIComponent(p.lat+','+p.lng);
 if(p.country==='Россия')return 'https://yandex.ru/maps/?mode=routes&rtext=~'+dest+'&rtt='+({walking:'pd',transit:'mt',driving:'auto'}[kind]);
 return 'https://www.google.com/maps/dir/?api=1&destination='+dest+'&travelmode='+kind;
}
function storyMapLinks(p,s,mode){
 if(disputedMapPoints.has(p.id))return '';
 const point=s.routeOK&&p.mappedExact!==false&&Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&!s.private&&!s.restricted;
 const css='button dark-outline';
 if(mode==='map-only'&&Number.isFinite(p.lat)&&Number.isFinite(p.lng))return external('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.lat+','+p.lng),'Открыть подтверждённый ориентир',css);
 if(s.restricted||mode==='archive')return '';
 if(mode==='china')return external('https://www.amap.com/','Amap',css)+external('https://map.baidu.com/','Baidu Maps',css);
 const scope=namedArea(p);
 const searchQuery=encodeURIComponent(scope||p.country||p.name);
 const areaLink=p.country==='Россия'?'https://yandex.ru/maps/?text='+searchQuery:'https://www.google.com/maps/search/?api=1&query='+searchQuery;
 if(!point||mode==='area'||mode==='city')return external(areaLink,mode==='city'?'Посмотреть город на карте':'Найти район на карте',css);
 if(['oldTown','water','cable','park','island'].includes(mode)){
  const q=encodeURIComponent(p.name+', '+scope);
  const u=p.country==='Россия'?'https://yandex.ru/maps/?text='+q:'https://www.google.com/maps/search/?api=1&query='+q;
  return external(u,'Найти место на карте',css);
 }
 return external(storyDirectionURL(p,'walking'),'Пешком',css)+
  (['urban','pier'].includes(mode)?external(storyDirectionURL(p,'transit'),'Проверить транспорт',css):'')+
  external(storyDirectionURL(p,'driving'),mode==='pier'?'До берегового входа на авто':(p.country==='Вьетнам'?'На авто / такси (в т. ч. Grab)':'На авто / такси'),css)+
  (p.country==='Таиланд'&&p.city==='Паттайя'?external(ownTransferPattaya,'Карта тук-туков',css):'');
}
function placeLead(p,s){
 if(s.body?.length)return s.body;
 const name=p.name, city=p.city||p.country, type=p.category;
 const practical={
  'Еда':'Перед поездкой сверяйте именно заведение, а меню и часы работы проверяйте у него.',
  'Транспорт':'Различайте сам ориентир, вход и место посадки: они не всегда совпадают.',
  'Ночлег':'Проверяйте название, адрес и условия у того объекта, который собираетесь бронировать.',
  'Виды':'Проверьте подход до смотровой отдельно от точки, с которой открывается вид.',
  'Пляжи':'Спланируйте подход к берегу, а условия для купания оцените отдельно.',
  'Природа и пляжи':'Подход к природному месту и разрешённую парковку лучше проверить до выезда.',
  'Культура':'При самостоятельном визите заранее проверяйте, есть ли доступ и какие правила действуют на месте.',
  'Под крышей':'Уточните, работает ли место на выбранную дату и с какой стороны удобнее войти.'
 }[type]||'Проверьте, где находится доступный вход и можно ли посетить место в выбранное время.';
 return [s.mode==='archive'?name+' остался в путеводителе как часть нашего прошлого выпуска. Рассчитывать на визит по старым кадрам не стоит.':name+' — одна из остановок в нашем путеводителе по направлению «'+city+'». '+practical];
}
function renderStory(p,{single=false,dialog=false}={}){
 const s=storyPlaceData[p.id]||{};
 const mode=mapMode(p,s);
 const head=dialog?'h2':single?'h1':'h3';
 const img=(!s.private&&!s.restricted&&p.photo)?'<figure class="story-photo"><img loading="lazy" decoding="async" src="'+e(p.photo)+'" alt="'+e('Кадр из нашего выпуска: '+p.name)+'"><figcaption>Кадр из нашего выпуска</figcaption></figure>':'';
 const titleId=dialog?' id="detail-title"':'';
 const leads=placeLead(p,s);
 const showTips=s.advice&&!leads.includes(s.advice);
 const showOrientation=s.orientation&&!leads.includes(s.orientation);
 const travel=storyMapLinks(p,s,mode);
 const blocks='<div class="story-route"'+(single?' id="story-directions"':'')+'><h4>Как добраться</h4>'+
 (s.ourWay?.length?'<div class="story-own"><strong>Как добирались мы</strong>'+s.ourWay.map(t=>'<p>'+e(t)+'</p>').join('')+'</div>':'')+
 (s.accessOptions?.length?'<dl class="story-transport-options">'+s.accessOptions.map(([label,detail])=>'<dt><strong>'+e(label)+'</strong></dt><dd><p>'+e(detail)+'</p></dd>').join('')+'</dl>':'<p>'+e(s.access||tripNotes[mode]||tripNotes.area)+'</p>')+
 (s.address&&!s.private&&!s.restricted?'<p class="story-address"><strong>Публичный адрес:</strong> '+e(s.address)+'</p>':'')+
 (travel?'<div class="story-actions">'+travel+'</div>':'')+
 (s.src?'<p class="story-source">'+[[s.source,s.src],...(s.extraSources||[])].map(([label,url])=>external(url,label,'story-source-link')).join(' · ')+' · сверено '+e(s.verifiedDate||'22 декабря 2026')+'</p>':'')+'</div>';
 const routeBody=mode==='archive'&&s.restricted?'':blocks;
 const healthPrice=s.prices?.length?'<details class="story-prices"><summary>Цены, которые мы записали ('+s.prices.length+')</summary><p>Из прежних поездок, не действующий прайс.</p><ul>'+s.prices.map(v=>'<li>'+e(v)+'</li>').join('')+'</ul></details>':'';
 const videoLinks=(vv,vk)=>{
   const main=vv.filter(([,u])=>episodePlatformURL('youtube',u)||episodePlatformURL('rutube',u))
    .map(([n,u])=>external(u,n,episodePlatformURL('youtube',u)?'button filled':'button dark-outline')).join('');
   return main+(vk?external(vk,'VK Видео · весь выпуск'):'');
 };
 const videoId=single?' id="story-media"':'';
 const visitVideos=(s.videos||[]).map(([name,ts,vv])=>({name,ts,vv,vk:vkStoryCopy(vv)}));
 const videoRows=visitVideos.map(({name,ts,vv,vk})=>'<li><strong>'+e(name)+'</strong>'+(ts?' <small>с '+e(ts)+'</small>':'')+'<div class="story-actions">'+videoLinks(vv,vk)+'</div></li>');
 const primary=videoRows.slice(0,1).join('');
 const more=videoRows.length>1?'<details class="story-video-more"><summary>Другие выпуски об этом месте ('+(videoRows.length-1)+')</summary><ul>'+videoRows.slice(1).join('')+'</ul></details>':'';
 const legacyVideos=p.video.map(x=>[x.name,x.href]);
 const legacyVk=vkStoryCopy(legacyVideos);
 const moreVk=visitVideos.some(v=>v.vk)?'':'<div class="story-actions">'+vkChannelLink()+'</div>';
 const videos=s.private||s.restricted?'':primary?'<div class="story-videos"'+videoId+'><h4>Наше видео об этом месте</h4><ul>'+primary+'</ul>'+more+moreVk+'</div>':legacyVideos.length?'<div class="story-videos"'+videoId+'><h4>Наше видео об этом месте</h4><div class="story-actions">'+videoLinks(legacyVideos,legacyVk)+(legacyVk?'':vkChannelLink())+'</div></div>':'';
 const storyOutline=single?'<nav class="reader-outline" aria-label="В этой статье"><a href="#story-about">О месте</a>'+(routeBody?'<a href="#story-directions">Как добраться</a>':'')+(videos?'<a href="#story-media">Наши видео</a>':'')+'</nav>':'';
 const footer='<div class="story-footer">'+(!single?'<a class="button dark-outline" href="'+storyHref(p.id)+'">Отдельная статья</a>':'')+saveIcon(p)+(!s.private&&!s.restricted?'<a class="story-atlas" href="'+e(p.atlas)+'">Это место в Atlas</a>':'')+'</div>';
 return '<article class="place-story"'+(dialog?'':' id="place-'+e(p.id)+'"')+'><header class="story-header"><p class="eyebrow">'+e([...new Set([geoFor(p)[2],placeGeo(p),publicPlaceType(p)].filter(Boolean))].join(' · '))+'</p><'+head+titleId+'>'+e(p.name)+'</'+head+'>'+(s.visit?'<p class="story-visit">'+e(s.visit)+'</p>':'')+'</header>'+storyOutline+'<div class="story-narrative'+(img?' with-photo':'')+'"'+(single?' id="story-about"':'')+'><div class="story-lead">'+leads.map(t=>'<p>'+e(t)+'</p>').join('')+(showTips?'<p><strong>Наш совет:</strong> '+e(s.advice)+'</p>':'')+(showOrientation?'<p class="story-orientation"><strong>Что искать на месте:</strong> '+e(s.orientation)+'</p>':'')+'</div>'+img+'</div>'+routeBody+(s.highlights?.length?'<div class="story-highlights"><strong>Что отметили в поездке:</strong> '+e(s.highlights.join(' · '))+'</div>':'')+healthPrice+videos+footer+'</article>';
}
function showCards(){
 updateSelectReadouts();
 const query=$('#search').value, country=$('#place-country').value,city=$('#place-city').value,type=$('#place-category').value;
 const single=Object.hasOwn(byId,storyParam)?byId[storyParam]:null;
 if(single){
  $('#cards').innerHTML=renderStory(single,{single:true});
  $('#places-more').hidden=true;
  return;
 }
 const list=storyOrder.filter(p=>(category!=='Сохранённое'||saved.has(p.id))&&geographicMatch(p,country,$('#place-region').value,city)&&(!type||type===publicPlaceType(p))&&themeMatches(p)&&matches(query,[p.name,p.en,p.city,...geoFor(p),publicPlaceType(p),...(storyPlaceData[p.id]?.body||[])].join(' ')));
 placeDiscovery(list,country,city);
 $('#results').textContent=list.length?'Найдено: '+countWord(list.length,['место','места','мест']):category==='Сохранённое'?'Здесь будут места, которые ты сохранишь.':'Ничего не нашлось. Попробуй другое название.';
 $('#places-more').hidden=list.length<=placeLimit;
 $('#cards').innerHTML=list.slice(0,placeLimit).map(p=>previewStory(p)).join('')||(category==='Сохранённое'?'':'<div class="empty">Сбрось фильтр или попробуй «Джомтьен».</div>');
}
function showRoute(id=selectedRoute){
 const inCountry=real.filter(r=>!routeCountry||r.country===routeCountry);
 const choices=routeMode==='real'?inCountry.filter(r=>!routeKind||r.kind===routeKind):ideas;
 const route=choices.find(t=>t.id===id)||choices[0];if(!route)return;
 selectedRoute=route.id;
 const rc=$('#route-country'), kind=$('#route-kind'), select=$('#route-select');
 rc.closest('.filter-field').hidden=routeMode==='ideas';rc.value=routeCountry;
 kind.closest('.filter-field').hidden=routeMode==='ideas';
 kind.innerHTML='<option value="">Все направления</option>'+[...new Set(inCountry.map(r=>r.kind))].map(k=>'<option>'+e(k)+'</option>').join('');
 kind.value=routeKind;
 select.innerHTML=choices.map(r=>'<option value="'+e(r.id)+'">'+e(r.title)+'</option>').join('');select.value=route.id;
 updateSelectReadouts();
 for(const b of document.querySelectorAll('[data-route-mode]'))b.setAttribute('aria-pressed',String(b.dataset.routeMode===routeMode));
 $('#route-tabs').hidden=routeMode==='real';
 $('#route-tabs').innerHTML=ideas.map(t=>'<button type="button" id="route-'+e(t.id)+'" role="tab" data-route="'+e(t.id)+'" aria-controls="route-panel" aria-selected="'+(t.id===id)+'">'+e(t.tab)+'</button>').join('');
 const panel=$('#route-panel');if(routeMode==='real'){
  panel.removeAttribute('aria-labelledby');panel.setAttribute('role','region');panel.setAttribute('aria-label','Выбранная поездка');
  panel.innerHTML='<div>'+(route.photo?'<img class="route-cover" src="'+e(route.photo)+'" alt="Обложка нашего выпуска" decoding="async">':'')+'<p class="eyebrow">'+e([route.country,route.kind,route.season].filter(Boolean).join(' · '))+'</p><h3>'+e(route.title)+'</h3><div class="detail-actions">'+routeReleaseLinks(route)+(route.stops.some(([s])=>Number.isFinite(byId[s]?.lat)&&Number.isFinite(byId[s]?.lng))?'<button class="button dark-outline" type="button" data-route-map="'+e(route.id)+'">Остановки на карте</button>':'')+'</div></div><div>'+(route.stops.length?'<h4>Остановки в порядке выпуска</h4><ol class="stops">'+route.stops.map(([s,t,n],i)=>'<li class="stop"><button type="button" data-open="'+e(s)+'"><span class="step">'+(i+1)+'</span><span><strong>'+e(byId[s]?.name||t)+'</strong><small>Открыть место</small></span></button>'+(Number.isInteger(n)&&!storyPlaceData[s]?.private&&!storyPlaceData[s]?.restricted?external(route.video+(n?'?t='+n:''),'Видео · '+stamp(n)):'')+'</li>').join('')+'</ol>':'')+(route.moments.length?'<h4>Что посмотреть в выпуске</h4><ul class="moment-list">'+route.moments.map(([n,v])=>'<li>'+external(route.video+(n?'?t='+n:''),stamp(n)+' · '+v)+'</li>').join('')+'</ul>':'')+(!route.stops.length&&!route.moments.length?'<p>Подробности поездки в видео. Точки на карту не добавлены, пока не сверены.</p>':'')+'</div>';
  return;
 }
 panel.removeAttribute('aria-label');panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby','route-'+route.id);
 panel.innerHTML='<div><h3>'+e(route.title)+'</h3><p>'+e(route.desc)+'</p><p class="route-facts">'+e(route.fact)+'</p><button class="button dark-outline" type="button" data-route-map="'+e(route.id)+'">Показать остановки на карте</button></div><ol class="stops">'+route.stops.map(([s,t],i)=>'<li class="stop"><button type="button" data-open="'+e(s)+'"><span class="step">'+(i+1)+'</span><span><strong>'+e(byId[s].name)+'</strong><small>'+e(t)+'</small></span></button></li>').join('')+'</ol>';
}
const modal=$('#detail');
function fillDetail(p){$('#detail-content').innerHTML=renderStory(p,{dialog:true});}
function openPlace(id){const p=byId[id];if(!p)return; previousFocus=document.activeElement;current=p;fillDetail(p);if(!modal.open)modal.showModal();modal.querySelector('.close').focus();}
modal.addEventListener('close',()=>{current=null;if(previousFocus?.isConnected)previousFocus.focus();});
modal.querySelector('.close').addEventListener('click',()=>modal.close());
modal.addEventListener('click',event=>{if(event.target===modal)modal.close();});
document.addEventListener('click',event=>{
 const target=event.target.closest('button');
 if(!target)return;
 if(target.dataset.country){pickCountry(target.dataset.country);return;}
 if(target.dataset.open){openPlace(target.dataset.open);return;}
 if(target.dataset.storyTheme!==undefined){storyTheme=storyTheme===target.dataset.storyTheme?'':target.dataset.storyTheme;$('#place-category').value='';category='Все';placeLimit=12;typeOptions();setPlaceFilterURL();showCards();focusPlaceList();return;}
 if(target.dataset.storyRegion!==undefined){$('#place-region').value=target.dataset.storyRegion;updateRegion();$('#place-region').focus({preventScroll:true});return;}
 if(target.dataset.storyCity!==undefined){$('#place-city').value=$('#place-city').value===target.dataset.storyCity?'':target.dataset.storyCity;category='Все';placeLimit=12;typeOptions();setPlaceFilterURL();showCards();syncMapScope();focusPlaceList();return;}
 if(target.dataset.storySaved!==undefined){category=category==='Сохранённое'?'Все':'Сохранённое';if(category==='Сохранённое'){$('#place-country').value='';$('#place-region').value='';$('#place-city').value='';$('#place-category').value='';$('#search').value='';storyTheme='';regionOptions();cityOptions();typeOptions();}placeLimit=12;setPlaceFilterURL();showCards();focusPlaceList();return;}
 if(target.dataset.storyClear!==undefined){$('#place-country').value='';$('#place-region').value='';$('#place-city').value='';$('#place-category').value='';$('#search').value='';storyTheme='';category='Все';placeLimit=12;regionOptions();cityOptions();typeOptions();setPlaceFilterURL();showCards();syncMapScope();focusPlaceList();return;}

 if(target.dataset.save){
  const id=target.dataset.save;save(byId[id]);showCards();
  if(current){fillDetail(current);modal.querySelector('[data-save]')?.focus();}
  else [...document.querySelectorAll('[data-save]')].find(x=>x.dataset.save===id)?.focus({preventScroll:true});return;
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
 $('#route-country').value=c;$('#place-country').value=c;$('#episode-country').value=c;$('#episode-season').value='';$('#place-region').value='';$('#place-city').value='';$('#place-category').value='';$('#search').value='';storyTheme='';regionOptions();cityOptions();typeOptions();
 category='Все';placeLimit=12;episodeLimit=12;syncSeasons();showRoute();showCards();showEpisodes();
 syncMapScope();
 setPlaceFilterURL('#place-discovery');
 $('#place-discovery').scrollIntoView();
}
$('#country-covers').innerHTML=countries.map(c=>{
 const places=data.filter(p=>p.country===c).length, trips=real.filter(r=>r.country===c).length;
 return '<button class="country-cover" data-country="'+e(c)+'" type="button"><span class="country-cover__media">'+(countryCover[c]?'<img src="'+e(countryCover[c])+'" alt="" loading="lazy">':'')+'</span><span class="country-cover__caption"><strong>'+e(c)+'</strong><small>'+e(countrySub[c])+'</small><small>'+countWord(places,['место','места','мест'])+' · '+countWord(trips,['поездка','поездки','поездок'])+'</small></span></button>';
}).join('');
$('#route-country').addEventListener('change',ev=>{routeCountry=ev.target.value;routeKind='';showRoute();});
function geographicRefresh(){placeLimit=12;typeOptions();setPlaceFilterURL();showCards();syncMapScope();}
function updateRegion(){storyTheme='';category='Все';$('#place-city').value='';cityOptions();geographicRefresh();}
$('#place-country').addEventListener('change',()=>{$('#place-region').value='';$('#place-category').value='';regionOptions();updateRegion();});
$('#place-region').addEventListener('change',updateRegion);
$('#place-city').addEventListener('change',geographicRefresh);
$('#place-category').addEventListener('change',()=>{placeLimit=12;setPlaceFilterURL();showCards();});
$('#place-discovery').addEventListener('click',ev=>{
 const a=ev.target.closest('[data-guide-trip]');if(!a)return;
 routeMode='real';routeCountry=$('#place-country').value;routeKind='';
 selectedRoute=routesForScope(...chosenGeo())[0]?.id||'';showRoute();
});
$('#places-more').addEventListener('click',()=>{placeLimit+=PLACE_BATCH;showCards();});
document.addEventListener('error',ev=>{const img=ev.target;if(img instanceof HTMLImageElement&&img.closest('.card,.detail-img,.country-cover,.route-panel,.episode-thumb,.story-photo,.place-preview-photo'))img.hidden=true;},true);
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
 updateSelectReadouts();
 const query=$('#episode-search').value, playlist=$('#episode-season').value,country=$('#episode-country').value;
 const found=episodes.filter(v=>(!country||v.countries.includes(country))&&(!playlist||v.playlists.includes(playlist))&&matches(query,v.title+' '+episodeChapterGroups(v).flatMap(g=>g.chapters.map(r=>r[1])).join(' ')));
 $('#episode-results').textContent='Найдено: '+found.length+' из '+episodes.length+' выпусков';
 $('#episode-list').innerHTML=found.slice(0,episodeLimit).map(v=>{
   const platforms=Object.keys(episodePlatforms).map(k=>[k,episodePlatformURL(k,k==='vk'?fullVkEpisode(v.links?.vk):v.links?.[k])]).filter(([,u])=>u);
   const chapterGroups=episodeChapterGroups(v);
   return '<article class="episode-card"><div class="episode-card__top"><h3>'+e(v.title)+'</h3>'+episodeThumb(v)+'</div>'+
    (platforms.length?'<div class="episode-card__links" role="group" aria-label="Где смотреть выпуск">'+platforms.map(([k,u],i)=>'<a class="button '+(i?'dark-outline':'filled')+'" href="'+e(u.href)+'" target="_blank" rel="noopener noreferrer" aria-label="'+e('Смотреть «'+v.title+'» на '+episodePlatforms[k].label)+'">'+e(episodePlatforms[k].label)+'</a>').join('')+'</div>':'')+
    (!platforms.some(([k])=>k==='vk')?'<div class="episode-card__links">'+external(vkChannelURL,'Канал в VK Видео','story-source-link')+'</div>':'')+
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
$('#search').addEventListener('input',()=>{placeLimit=12;setPlaceFilterURL('');showCards();});
$('#place-count').textContent=data.length+' мест';
$('#map-filter').innerHTML='<option value="all">Все места</option>'+countries.map(c=>'<option value="country:'+e(c)+'">'+e(c)+'</option>').join('')+routes.filter(t=>t.stops.some(([id])=>Number.isFinite(byId[id]?.lat)&&Number.isFinite(byId[id]?.lng))).map(t=>'<option value="'+e(t.id)+'">'+e(t.tab||t.title)+'</option>').join('');
let map, pins, tiles;
function syncMapGeographyControls(){
 for(const n of ['country','region','city']){
  const from=$('#place-'+n),to=$('#map-'+n);
  to.innerHTML=from.innerHTML;to.value=from.value;
 }
}
for(const n of ['country','region','city'])$('#map-'+n).addEventListener('change',ev=>{
 const field=$('#place-'+n);field.value=ev.target.value;field.dispatchEvent(new Event('change'));
});
function syncMapScope(){
 syncMapGeographyControls();
 const field=$('#map-filter');
 const details=chosenGeo().some(Boolean);
 field.querySelector('[value=place-scope]')?.remove();
 if(details){const option=new Option('География из списка: '+placeScopeLabel(),'place-scope');field.add(option,1);field.value=option.value;}
 else field.value='all';
 if(map)renderMap();else updateSelectReadouts();
}
const disputedMapPoints=new Set(['kafe-v-svoem-dao','restoran-hochu-puri','tamozhennyy-terminal-2','poyuschiy-fontan','restoran-berega']);

function renderMap(){
 updateSelectReadouts();
 const choice=$('#map-filter').value;const route=routes.find(r=>r.id===choice);
 const points=(route?route.stops.map(([id])=>byId[id]):choice==='place-scope'?data.filter(p=>geographicMatch(p,...chosenGeo())):choice.startsWith('country:')?data.filter(p=>geographicMatch(p,choice.slice(8))):data).filter(p=>p&&!disputedMapPoints.has(p.id)&&Number.isFinite(p.lat)&&Number.isFinite(p.lng));
 $('#map-scope-status').textContent=points.length?countWord(points.length,['точка','точки','точек'])+' на карте':'В этом разделе пока нет подтверждённых для карты точек. Карточки доступны в списке.';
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
  m.bindPopup('<strong>'+e(p.name)+'</strong><br>'+e(placeGeo(p))+((p.mappedExact??p.exact)?'':'<br>Ориентир по району')+'<br><button data-open="'+e(p.id)+'" class="popup-button" type="button">Открыть место</button>');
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
function initEditorialStory(){
 restorePlaceFilters();
 if(!Object.hasOwn(byId,storyParam)){
  const c=$('#place-country').value;
  if(c&&!guideParams.has('route')){
   routeCountry=c;routeMode='real';showRoute();
   $('#episode-country').value=c;syncSeasons();showEpisodes();
   syncMapScope();
  }
  return;
 }
 document.body.classList.add('story-mode');
 $('#story-back').hidden=false;
 $('#story-back a').href=listHref();
 const p=byId[storyParam];
 document.title=p.name+' — Наш путеводитель';
 document.querySelectorAll('.topbar a[href^="#"],.skip[href^="#"]').forEach(a=>a.setAttribute('href','./'+a.getAttribute('href')));
 const canonical=document.querySelector('link[rel="canonical"]');
 if(canonical)canonical.href=new URL('?place='+encodeURIComponent(storyParam),location.href).href;
}
initialRoute();initEditorialStory();showCards();syncMapGeographyControls();initSelectReadouts();
if(document.body.classList.contains('story-mode')&&location.hash.startsWith('#place-'))requestAnimationFrame(()=>document.getElementById('place-'+storyParam)?.scrollIntoView());
