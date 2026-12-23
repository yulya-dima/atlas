'use strict';
const $=id=>document.getElementById(id), BASE='https://yulya-dima.github.io/atlas/';
const categoryKind={'Еда':'кафе и ресторан','Ночлег':'отель','Пляжи':'пляж','Культура':'достопримечательность','Виды':'смотровая','Транспорт':'транспорт','Природа и пляжи':'природа','Под крышей':'торговый центр','Поездки':'достопримечательность','Места и занятия':'достопримечательность'};
const PLACES=(window.PATTAYA_PLACES||[]).map(p=>{
 const geo=window.ATLAS_GUIDE_GEO?.[p.id]||['Регион уточняется',p.city||'Место уточняется',p.country];
 const meta=window.ATLAS_RUBRIC_META?.[p.id]||[],s=window.ATLAS_PLACE_STORIES?.[p.id]||{};
 const blocked=!!(s.private||s.restricted), photo=p.photo&&!blocked?new URL(p.photo,location.href).href:'';
 const x={...p,country:geo[2],region:geo[0],city:geo[1],district:meta[1]||'',kind:meta[0]||categoryKind[p.category]||'достопримечательность',
 story:blocked?{body:['Для этого места подробности ограничены.']}:s,photo,
 safeRoute:!blocked&&!!s.routeOK&&p.exact===true&&p.mappedExact!==false&&Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&!!p.location};
 if(blocked)Object.assign(x,{lat:null,lng:null,atlas:'',location:'',video:[],tip:'Для этого места подробности ограничены.',price:'',blocked:true});
 return x;
});
const cityThemes={'Паттайя':['#176050','pattaya'],'Бангкок':['#174a9d','bangkok'],'Фукуок':['#bd6124','phuquoc'],'Ко Чанг':['#27684f','kohchang'],'Баку':['#a64033','baku'],'Акташ':['#41694e','altai']};
const countryThemes={'Таиланд':['#176050','country-thailand'],'Вьетнам':['#bd6124','country-vietnam'],'Азербайджан':['#963f31','country-azerbaijan'],'Россия':['#385f52','country-russia'],'Китай':['#a23c31','']};
const exact=(...k)=>x=>k.includes(x.kind);
const match=(...words)=>x=>words.some(w=>new RegExp(w,'i').test(x.name+' '+x.kind));
const both=(a,b)=>x=>a(x)&&b(x);
const eat=exact('кафе и ресторан','безлимитный буфет','уличная еда','кофейня и десерты');
const routes=exact('пирс и паром','причал','аэропорт','метро','транспорт');
const groups=[
 {title:'Основная информация',subs:[
  {id:'hello',label:'Знакомство',icon:'☀',article:'hello'},{id:'how',label:'Как устроен путеводитель',icon:'≡',article:'how'}]},
 {title:'Подготовка к поездке',subs:[
  {id:'documents',label:'Визы и документы',icon:'▤',article:'documents'},{id:'money',label:'Деньги и обмен валюты',icon:'฿',article:'money'},{id:'transport',label:'Как добраться и передвигаться',icon:'⌖',test:routes,article:'transport'},{id:'housing',label:'Отели и жильё',icon:'⌂',test:exact('отель','кондо','стоянка')}]},
 {title:'Места',subs:[
  {id:'culture',label:'Достопримечательности и храмы',icon:'♜',test:exact('достопримечательность','храм','музей','смотровая','улица','города и районы')},
  {id:'beaches',label:'Пляжи и острова',icon:'≈',test:exact('пляж','остров')},
  {id:'nature',label:'Парки и природа',icon:'♧',test:exact('природа','озеро','парк и сад','плантация','горячий источник')},
  {id:'fun',label:'Развлечения и досуг',icon:'✦',test:exact('парк развлечений','активный отдых','шоу','прогулка на воде','праздник','океанариум','зоопарк','аквапарк','слоны','ферма с животными')},
  {id:'food',label:'Где поесть?',icon:'♨',test:eat},
  {id:'breakfast',label:'Завтраки',icon:'☕',test:both(eat,match('завтрак','breakfast','бранч'))},
  {id:'coffee',label:'Кофейни и десерты',icon:'☕',test:exact('кофейня и десерты')},
  {id:'streetfood',label:'Местная кухня и стритфуд',icon:'♨',test:x=>exact('уличная еда','безлимитный буфет')(x)||both(eat,match('тайская','том.?ям','вьетнамская','морепродукт','кухня','thai','фо ','бун '))(x)},
  {id:'markets',label:'Рынки и ночные рынки',icon:'▥',test:exact('рынок','ночной рынок','развал и барахолка')},
  {id:'bars',label:'Бары и вечерние места',icon:'◒',test:exact('бар','ночная улица')},
  {id:'beachclubs',label:'Пляжные клубы',icon:'☀',test:match('beach club','бич клуб','пляжный клуб')},
  {id:'families',label:'Семьям с детьми',icon:'♡',test:exact('зоопарк','аквапарк','океанариум','ферма с животными','парк развлечений','слоны')},
  {id:'sport',label:'Спорт и активный отдых',icon:'◇',test:exact('спорт','скейт-парк','активный отдых')},
  {id:'wellness',label:'Массаж и уход за собой',icon:'✿',test:exact('массаж','салон красоты')},
  {id:'cowork',label:'Коворкинги и работа',icon:'▣',test:match('коворкинг','coworking')}
 ]},
 {title:'Полезное',subs:[
  {id:'shops',label:'Торговые центры и магазины',icon:'▦',test:exact('магазин','супермаркет','торговый центр')},
  {id:'bank',label:'Обменники и банки',icon:'฿',test:exact('банк и обмен','банкомат')},
  {id:'rent',label:'Аренда байков и транспорта',icon:'◉',test:exact('аренда транспорта')},
  {id:'health',label:'Медицина и аптеки',icon:'✚',test:exact('клиника и больница','аптека')},
  {id:'pets',label:'Всё для питомцев',icon:'♡',test:match('ветеринар','ветклиник','зоомагазин','груминг')},
  {id:'localdocs',label:'Местные документы и учреждения',icon:'▤',test:exact('документы и визы','почта')},
  {id:'car',label:'Авто, заправки и сервис',icon:'◉',test:exact('заправка','автомойка и сервис')},
  {id:'apps',label:'Полезные приложения и ссылки',icon:'▣',article:'apps'},
  {id:'map',label:'Общая карта со всеми локациями',icon:'⌖',article:'map'},
  {id:'all',label:'Все места города',icon:'≡',test:()=>true}
 ]}
];
const rubrics=groups.flatMap(g=>g.subs);
const countries=[...new Set(PLACES.map(x=>x.country))].sort((a,b)=>a==='Таиланд'?-1:b==='Таиланд'?1:a.localeCompare(b,'ru'));
let country='Таиланд', region='Чонбури', city='Паттайя', current={type:'home'}, lastList=null, visibleCount=24;
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function safeURL(u){try{let x=new URL(u);return /^https?:$/.test(x.protocol)?x.href:''}catch{return ''}}
const link=(u,t,cls='')=>safeURL(u)?'<a class="'+cls+'" href="'+escape(safeURL(u))+'" target="_blank" rel="noopener noreferrer">'+escape(t)+'</a>':'';
const cityPlaces=()=>PLACES.filter(x=>x.country===country&&x.region===region&&(x.city===city||x.city.startsWith(city+' · ')));
const fmt=n=>n.toLocaleString('ru-RU');
function updateSelector(){
 $('country').replaceChildren(...countries.map(n=>new Option(n,n)));$('country').value=country;
 const countryList=PLACES.filter(x=>x.country===country), count=(list,key,value)=>list.filter(x=>x[key]===value).length;
 const rs=[...new Set(countryList.map(x=>x.region))].sort((a,b)=>count(countryList,'region',b)-count(countryList,'region',a)||a.localeCompare(b,'ru'));
 if(!rs.includes(region))region=rs[0];$('region').replaceChildren(...rs.map(n=>new Option(n,n)));$('region').value=region;
 const within=countryList.filter(x=>x.region===region);
 const localities=[...new Set(within.flatMap(x=>x.city.includes(' · ')?[x.city.split(' · ')[0],x.city]:[x.city]))].sort((a,b)=>within.filter(x=>x.city===b||x.city.startsWith(b+' · ')).length-within.filter(x=>x.city===a||x.city.startsWith(a+' · ')).length||a.localeCompare(b,'ru'));
 if(!localities.includes(city))city=localities[0];$('city').replaceChildren(...localities.map(n=>new Option(n,n)));$('city').value=city;
}
function setupCover(){let theme=cityThemes[city]||cityThemes[city.split(' · ')[0]]||countryThemes[country]||['#176050',''];document.documentElement.style.setProperty('--accent',theme[0]);document.documentElement.style.setProperty('--sub',theme[0]);$('coverTitle').textContent=city;$('kicker').textContent=country.toUpperCase()+' / '+region.toUpperCase();$('placeCount').textContent=fmt(cityPlaces().length)+' мест из наших выпусков';let hero=theme[1]?'rubrics-media/'+theme[1]+'.webp':'';if(hero){$('hero').style.backgroundImage='url("'+hero+'")';$('hero').querySelector('.photoTag').textContent=theme[1].startsWith('country-')?'Обложка направления':'Кадр из нашего выпуска'}else{$('hero').style.backgroundImage='linear-gradient(120deg,#102c37,#36644f)';$('hero').querySelector('.photoTag').textContent='Наш путеводитель'}}
function renderHome(scroll=false){current={type:'home'};lastList=null;$('cover').hidden=false;$('contents').hidden=false;$('reading').hidden=true;$('query').value='';setupCover();const all=cityPlaces();$('contents').innerHTML=groups.map(g=>{const subs=g.subs.map(r=>({...r,n:r.test?all.filter(r.test).length:null})).filter(r=>r.article||r.n>0);return subs.length?'<section class="section"><div class="section-head"><h2>'+escape(g.title)+'</h2><small>'+subs.length+' рубрик</small></div><div class="rubrics">'+subs.map(r=>'<button class="rubric" data-rubric="'+r.id+'"><span class="icon" aria-hidden="true">'+r.icon+'</span><span class="label">'+escape(r.label)+'</span>'+(r.n?'<span class="count">'+fmt(r.n)+'</span>':'')+'<span class="chev" aria-hidden="true">›</span></button>').join('')+'</div></section>':''}).join('')+'<p class="smallNote">Цены в карточках указаны на дату нашей съёмки.</p>';if(scroll)window.scrollTo({top:0,behavior:'instant'})}
function read(title,subtitle,body,back='home'){ $('cover').hidden=true;$('contents').hidden=true;$('reading').hidden=false;$('reading').innerHTML='<div class="reader-top"><button class="back" data-back="'+back+'">'+(back==='list'?'‹ К списку':'‹ Содержание')+'</button><span class="kicker">'+escape(city)+'</span></div><h1 class="reader-title">'+escape(title)+'</h1>'+(subtitle?'<p class="lead">'+escape(subtitle)+'</p>':'')+body;window.scrollTo({top:0,behavior:'instant'})}
function card(x){let img=x.photo&&safeURL(x.photo)?'<img loading="lazy" src="'+escape(x.photo)+'" alt="" onerror="this.replaceWith(Object.assign(document.createElement(\'div\'),{className:\'placeholder\',textContent:\'⌖\'}))">':'<div class="placeholder">⌖</div>';return '<button class="card" data-place="'+escape(x.id)+'">'+img+'<div class="cardbody"><span class="meta">'+escape(x.kind)+(x.district&&x.district!==city?' · '+escape(x.district):'')+'</span><h3>'+escape(x.name)+'</h3><p>'+escape(x.story.body?.[0]||x.tip||'Открыть описание и видео')+'</p><div class="more">Подробнее · фото и видео</div></div></button>'}
function renderList(title,list,desc='',reset=true){if(reset)visibleCount=24;lastList={title,list,desc};current={type:'list'};const n=list.length;read(title,desc||fmt(n)+' мест из нашего путеводителя','<div class="cardgrid" id="cardGrid">'+list.slice(0,visibleCount).map(card).join('')+'</div>'+(n>visibleCount?'<button class="loadmore" id="loadMore">Показать ещё ('+fmt(n-visibleCount)+')</button>':'')+(!n?'<div class="article"><p>По этому запросу ничего не нашли. Попробуй другое название или выбери соседнюю рубрику.</p></div>':''))}
function openCategory(id){let r=rubrics.find(x=>x.id===id);if(!r)return;const list=r.test?cityPlaces().filter(r.test):[];if(r.article){showArticle(r.article,r.label,list);return}renderList(r.label,list)}
function articleBody(id){let name=escape(city), cc=escape(country);switch(id){
case 'hello':return '<h2>Привет! Мы Юля и Дима</h2><p>Это путеводитель по местам, которые мы показывали в своих путешествиях. Мы собрали фото, впечатления, цены на момент съёмки и ссылки на наши видео. Выбирай, что тебе интересно, и собирай свою поездку.</p><h2>'+name+' — выбирай по интересам</h2><p>В этом направлении уже '+fmt(cityPlaces().length)+' мест. Можно искать по названию или перейти в нужную рубрику — от пляжей и ресторанов до магазинов, жилья и транспорта.</p><div class="actions">'+link('https://www.youtube.com/@Uliya_Dima','Наш канал YouTube','primary-link')+link('https://vkvideo.ru/@uliia_dima','VK Видео')+link('https://rutube.ru/channel/10680831/','RUTUBE')+'</div>';
case 'how':return '<h2>С чего начать</h2><ol><li>Сначала выбери страну и город вверху.</li><li>Открой интересующую рубрику: она показывает только места из наших выпусков.</li><li>Нажми на карточку, чтобы прочитать историю, посмотреть фото, цены и видео с таймкодом.</li><li>Открой карту — если речь идёт о примерной точке, точный маршрут не обещаем.</li></ol><h2>Важное о ценах</h2><p>Цены указаны на дату нашей съёмки. Входы, адреса и расписание транспорта перед поездкой лучше проверить.</p>';
case 'documents':return '<h2>Перед выездом в '+cc+'</h2><ul><li>Проверь срок действия загранпаспорта и правила въезда именно для твоего гражданства.</li><li>Проверь, нужна ли виза, электронная анкета прибытия и подтверждающие документы.</li><li>Сохрани страховку, бронирования и контакты посольства офлайн.</li></ul>'+(country==='Таиланд'?'<div class="actions">'+link('https://tdac.immigration.go.th/','Официальная анкета прибытия TDAC','primary-link')+link('https://www.immigration.go.th/','Иммиграционная служба')+'</div>':'')+'<p class="historic">Это план рубрики, а не актуальная визовая инструкция. Правила въезда меняются — проверяйте исключительно официальные источники.</p>';
case 'money':return '<h2>Деньги перед поездкой</h2><p>Запланируй несколько способов оплаты. Проверь ограничения своей карты, курс и комиссии до обмена, и не полагайся только на один кошелёк или банкомат.</p><p>В нашем каталоге отдельные обменники и банки, если мы показывали их в выпусках. Курс и доступность услуг с даты видео могут измениться.</p><button class="back" data-rubric="bank">Посмотреть наши банки и обменники</button>';
case 'transport':return '<h2>Как добраться до нужного места</h2><p>В карточках указаны адрес и особенности подхода, когда их удалось подтвердить. Точки на карте бывают ориентировочными — не используй их как точный адрес посадки.</p><p>Для самостоятельной поездки сначала проверяй доступные маршруты, актуальные цены и расписания на день путешествия.</p><div class="actions">'+link(BASE,'Открыть Атлас','primary-link')+'</div>';
case 'apps':return '<h2>Что удобно иметь под рукой</h2><p>Карты, бронирования, связь и наш канал: путешествовать проще, когда нужные ссылки собраны в одном месте.</p><div class="actions">'+link('https://www.google.com/maps/','Google Maps')+link('https://www.openstreetmap.org/','OpenStreetMap')+link('https://t.me/uliia_dima','Наш Telegram')+link('https://t.me/uliashka_ai_bot','Спросить Юляшку')+'</div><p>Условия и доступность сервисов зависят от страны и региона.</p>';
case 'map':return '<h2>Все места на карте</h2><p>Путеводитель — для чтения и планирования, Атлас — для поиска географии. Открой нашу интерактивную карту. В каждой карточке есть отдельная ссылка на оригинальное место.</p><div class="actions">'+link(BASE,'Открыть Атлас наших мест','primary-link')+'</div><button class="back" data-rubric="all">Посмотреть все '+fmt(cityPlaces().length)+' мест города</button>';
default:return ''}}
function showArticle(id,title,list=[]){current={type:'article'};lastList=null;read(title,'Практическая рубрика · '+city,'<div class="article">'+articleBody(id)+'</div>'+(list.length?'<h2>Места из наших выпусков</h2><div class="cardgrid">'+list.map(card).join('')+'</div>':''))}
function showPlace(id){const x=PLACES.find(x=>x.id===id);if(!x)return;current={type:'place',id};let s=x.story||{}, body=s.body?.length?s.body:[x.tip].filter(Boolean);let photo=x.photo&&safeURL(x.photo)?'<img src="'+escape(x.photo)+'" alt="'+escape(x.name)+'" onerror="this.hidden=true">':'';let price=s.prices?.length?s.prices:x.price?[x.price]:[];let mapURL=x.lat!=null&&x.lng!=null?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(x.lat+','+x.lng):'';let videos=s.videos?.length?s.videos:[['Наш выпуск',x.ts||'',(x.video||[]).map(v=>[v.name,v.href])]];const addr=(s.address||s.orientation||mapURL)?'<h2>Где это и как добраться</h2>'+(s.address?'<p><b>'+escape(s.address)+'</b></p>':'')+(s.orientation?'<p>'+escape(s.orientation)+'</p>':'')+(s.accessOptions?.length?'<ul>'+s.accessOptions.map(y=>'<li>'+escape(typeof y==='string'?y:Object.values(y).join(' · '))+'</li>').join('')+'</ul>':'')+'<div class="actions">'+link(mapURL,'Показать на карте','primary-link')+(x.safeRoute?link(x.location,'Маршрут Google Maps'):'')+link(x.atlas,'Карточка в Атласе')+'</div>'+(!x.safeRoute&&mapURL?'<p class="historic">Метка для ориентира; точный вход или подъезд не подтверждён.</p>':''):'';
read(x.name,x.kind+' · '+x.city,'<article class="article">'+photo+'<h2>Наши впечатления</h2>'+body.map(z=>'<p>'+escape(z)+'</p>').join('')+(s.advice?'<p><b>Совет:</b> '+escape(s.advice)+'</p>':'')+(s.visit?'<p class="lead">'+escape(s.visit)+'</p>':'')+(price.length?'<h2>Цены из съёмки</h2><ul>'+price.map(z=>'<li>'+escape(z)+'</li>').join('')+'</ul><p class="historic">Исторические цены, актуальную стоимость уточняйте на месте.</p>':'')+addr+''+(videos.some(v=>v[2]?.length)?'<h2>Наши видео</h2>':'')+videos.filter(v=>v[2]?.length).map(v=>'<div class="video"><b>'+escape(v[0])+'</b><small>'+escape(v[1])+'</small><div class="actions">'+v[2].map(z=>link(z[1],z[0])).join('')+'</div></div>').join('')+'<div class="actions">'+(!x.blocked?link(BASE+'guide/?place='+encodeURIComponent(x.id),'Полная статья · источники и маршруты'):'')+'</div></article>',lastList?'list':'home')}
$('country').addEventListener('change',()=>{country=$('country').value;region='';city='';updateSelector();renderHome(true)});
$('region').addEventListener('change',()=>{region=$('region').value;city='';updateSelector();renderHome(true)});
$('city').addEventListener('change',()=>{city=$('city').value;renderHome(true)});
$('homeBrand').addEventListener('click',e=>{e.preventDefault();renderHome(true)});
$('searchBox').addEventListener('submit',e=>{e.preventDefault();let q=$('query').value.trim().toLowerCase().replace(/ё/g,'е');if(!q){renderHome(true);return}const norm=s=>String(s||'').toLowerCase().replace(/ё/g,'е');let arr=cityPlaces().filter(x=>norm([x.name,x.en,x.kind,x.tip,...(x.story?.body||[]),...(x.story?.highlights||[])].join(' ')).includes(q));renderList('Поиск: '+$('query').value,arr,fmt(arr.length)+' результатов в '+city)});
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.rubric)openCategory(b.dataset.rubric);else if(b.dataset.place)showPlace(b.dataset.place);else if(b.dataset.back){if(b.dataset.back==='list'&&lastList){let l=lastList;renderList(l.title,l.list,l.desc,false)}else renderHome(true)}else if(b.id==='loadMore'&&lastList){const scroll=window.scrollY,old=visibleCount;visibleCount+=24;const rest=lastList.list.slice(old,visibleCount);$('cardGrid').insertAdjacentHTML('beforeend',rest.map(card).join(''));if(lastList.list.length<=visibleCount)b.remove();else b.textContent='Показать ещё ('+fmt(lastList.list.length-visibleCount)+')';window.scrollTo(0,scroll)}});
updateSelector();renderHome();
