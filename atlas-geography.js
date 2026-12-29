/* Atlas map geography: immutable overlay of public place evidence, never a coordinate patch. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.AtlasGeography=api;
})(typeof globalThis==='undefined'?this:globalThis,function(){
 'use strict';
 const unassigned='Регион не уточнён', localUnknown='Место в регионе не уточнено';
 const docs={
  airportVVO:'https://aerovlad.ru/ru/contacts',
  airportOVB:'https://tolmachevo.ru/contacts/',
  airportBKK:'https://suvarnabhumi.airportthai.co.th/contact-us',
  lan:'https://www.tourismthailand.org/Attraction/ko-lan',
  samet:'https://www.tourismthailand.org/Attraction/ko-samet',
  trat:'https://www.tourismthailand.org/Destinations/Provinces/trat/471',
  lank:'https://www.thailandtourismdirectory.go.th/en/attraction/1689',
  angiang:'https://vasi.mae.gov.vn/Pages/chi-tiet-tin-tuc.aspx?ItemID=1922',
  duong:'https://bababaphuquoc.vn/en/lien-he/',
  srostki:'https://shukshin-museum.ru/contacts/',
  candy:'https://azerbaijan.travel/hiking-in-the-candy-cane-mountains',
  besh:'https://www.heritage.org.az/en/managed-units/beshbarmag-mountain-state-historical-cultural-and-nature-reserve',
  trio:'https://visit-primorye.ru/what-to-do/plyazh-triozyore',
  pass:'https://altai.travel/tourism/places/seminsky_pereval',
  river:'https://invest.amurobl.ru/investment-climate/invest-passport/g-blagoveshchensk/transportnaya-infrastruktura-i-svyaz/',
  laem:'https://boonsiriferry.com/en/news/ferry-from-laem-sok-to-koh-kood',
 };
 const localDefaults={
  Таиланд:{Паттайя:'Чонбури','Си-Рача':'Чонбури',Бангкок:'Бангкок',Районг:'Районг',Аюттхая:'Аюттхая',Самутсонгкхрам:'Самутсонгкхрам','Ко Чанг':'Трат','Ко Куд':'Трат',Трат:'Трат'},
  Россия:{Владивосток:'Приморский край',Уссурийск:'Приморский край',Находка:'Приморский край',Ливадия:'Приморский край',Благовещенск:'Амурская область','Ерофей Павлович':'Амурская область','Улан-Удэ':'Республика Бурятия',Ильинка:'Республика Бурятия',Новосибирск:'Новосибирская область',Култук:'Иркутская область',Хабаровск:'Хабаровский край',Акташ:'Республика Алтай',Чемал:'Республика Алтай',Манжерок:'Республика Алтай','Усть-Муны':'Республика Алтай',Иня:'Республика Алтай','Кызыл-Озёк':'Республика Алтай','Чернышевский район':'Забайкальский край',Щёлково:'Московская область',Красноярск:'Красноярский край',Биробиджан:'Еврейская автономная область','Великий Устюг':'Вологодская область',Сростки:'Алтайский край'},
  Азербайджан:{Баку:'Баку',Абшерон:'Абшеронский район'},
  Вьетнам:{Фукуок:'Анзянг'},
  Китай:{Хэйхэ:'Хэйлунцзян'},
 };
 const O=Object.create(null);
 function use(ids,region,locality,sources,memo){
  for(const id of ids)O[id]=Object.freeze({region,locality,sources:Object.freeze(sources),memo});
 }
 use(['aeroport-vladivostoka'],'Приморский край','Артём',[docs.airportVVO],'Аэропорт обслуживает Владивосток, официальный адрес в Артёме.');
 use(['rynok-s-mayakom'],'Чонбури','Паттайя · Джомтьен',['https://www.xn--l3cb2cwa9ac.com/eastern/chonburi/kikey-plaza/','https://rutube.ru/video/e4d96ce648fa964a4a4aa8151741b407/?t=471'],'Ориентир у маяка: входы Яй Мак и Kikey Plaza не объединены.');
 use(['tropikal-garden'],'Чонбури','Паттайя · Пратамнак',['https://siamoriental.net/projects/siam-oriental-tropical-garden/'],'Официальный проект на Пратамнаке; точка только ориентир.');
 use(['kin-kab-kia-thepprasit'],'Чонбури','Паттайя · Теппразит',['https://www.wongnai.com/restaurants/1944540TT-kin-kab-kia','https://guidepattaya.com/company/kinkabkia'],'Подтверждён адрес ресторана; числовая координата не подтверждена.');
 use(['bugrinskiy-most'],'Новосибирская область','Новосибирск',['https://old.novo-sibirsk.ru/dep/info/news/473634/'],'Координата мостового объекта; ориентир без маршрута/парковки.');
 use(['aeroport-tolmachevo'],'Новосибирская область','Обь',[docs.airportOVB],'Аэропорт обслуживает Новосибирск, официальный адрес в городе Обь.');
 use(['aeroport-suvarnabhumi'],'Самутпракан','Банг-Пхли',[docs.airportBKK],'Аэропорт обслуживает Бангкок, но находится в районе Банг-Пхли провинции Самутпракан.');
 use(['kafe-eldorado'],'Хабаровский край','Бикинский округ',['https://rutube.ru/video/298eed74f8c64d5328bd952fa60c98dd/?t=1180','https://yandex.com/maps/136027/verkhny-pereval/search/%D0%93%D0%B4%D0%B5%20%D0%BF%D0%BE%D0%B5%D1%81%D1%82%D1%8C/','https://restaurantguru.ru/Eldorado-Bikin'],'Кафе у Бикина, А-370; название трассы на Владивосток не означает нахождение в городе.');
 use(['srostki','pridorozhnyy-rynok-na-vezde-v-gornyy-altay'],'Алтайский край','Сростки',[docs.srostki],'Географическое направление Горный Алтай не заменяет субъект: село Сростки относится к Бийскому району Алтайского края.');
 use(['tri-ozerya'],'Приморский край','Партизанский округ',[docs.trio],'Бухта Триозёрье в Партизанском округе, не город Находка; координаты не сверены заново.');
 use(['seminskiy-pereval'],'Республика Алтай','Семинский перевал',[docs.pass],'Перевал на Чуйском тракте в Республике Алтай, не населённый пункт.');
 use(['levadiya'],'Приморский край','Ливадия (Находка)',['https://www.openstreetmap.org/relation/5207221','https://livadiya-hotel.ru/about/','https://rutube.ru/video/8ed183ec7f6e64b7309382ea361fe4a4/?t=1896'],'Указатель на повороте; микрорайон Находкинского городского округа, не спуск к пляжу.');
 use(['kafe-u-kolyana','doshaku'],'Еврейская автономная область','Кирга',['https://yandex.com/maps/org/u_kolyana/67574470465/','https://rutube.ru/video/c9a51a5e2919badcc7101fafb57e7478/?t=1682'],'Две сохранённые карточки одной остановки в селе Кирга у Биробиджана.');
 use(['goryachiy-istochnik'],'Республика Бурятия','Ильинка',['https://hot-basin.ru/','https://rutube.ru/video/af4cea1b705b6db3cfb07e0268e4096e/?t=1015'],'Село Ильинка Прибайкальского района, не пустой город.');
 use(['baban'],'Анзянг','Дыонгдонг (Фукуок)',[docs.angiang,docs.duong,'https://rutube.ru/video/952761f3d11c26ffa58958fcd084ffaa/?t=1444'],'Адрес заведения в Дыонгдонге. Фукуок входит в нынешнюю провинцию Анзянг с 1 июля 2025 года.');
 use(['dongdong'],'Анзянг','Дыонгдонг (Фукуок)',[docs.angiang,'https://vietnam.travel/things-to-do/5-ways-spend-days-phu-quoc'],'География входа подтверждена исходной карточкой: Дыонгдонг. Актуальный режим рынка не утверждается.');
 use(['karamelnye-gory'],'Хызинский район','Карамельные горы',[docs.candy,'https://www.openstreetmap.org/node/4784210892'],'Поездка из Баку не означает, что природная точка находится в Баку.');
 use(['gora-beshbarmag'],'Сиязанский район','Гора Бешбармаг',[docs.besh,'https://rutube.ru/video/4460962b4eb0259e7182749dc9531d58/?t=2032'],'Метка горы, вид из автобуса с трассы; не адрес высадки и не центральный Баку.');
 use(['restoran-nargile','restoran-veten-mardakan'],'Баку','Шувалан (Хазарский район)',['https://yandex.com/maps/org/veten_merdekan/232891505047/','https://rutube.ru/video/4460962b4eb0259e7182749dc9531d58/?t=2589'],'Фактический адрес в Шувалане, административно в городе Баку. Название ресторана не определяет посёлок.');
 use(['rozovoe-ozero-masazyr','hardalan'],'Абшеронский район','Масазыр',['https://www.openstreetmap.org/#map=14/40.5073/49.7746','https://azerbaijan.travel/absheron-peninsula'],'Отмечен берег озера; не автомобильный вход и не отдельная точка в центре Баку.');
 use(['ostrov-ko-lan','plyazh-ko-lan','plyazh-makich','plyazh-tayay','xiabi-beach-candy-2','pirs-tavaen-ko-lan','supermarket-seven-eleven','smotrovaya-na-ko-lane','naban-ko-lan'],'Чонбури','Ко Лан',[docs.lan,docs.lank],'Остров, а не материковая Паттайя. Принадлежность проверена по названию/адресу; координаты не пересчитывались.');
 use(['ostrov-ko-samet','plyazh-ao-pakarang','natsionalnyy-park-tailanda','seni-fc','otel-silver-send-ko-samet','kafeshka-laeng','minimarket-vozle-otelya-silver-sand','otel-bonvayazh'],'Районг','Ко Самет',[docs.samet],'Остров в провинции Районг; местоположение отдельного места может оставаться приблизительным.');
 use(['slonove-shou-na-plyazhe'],'Трат','Ко Чанг',[docs.trat,'https://www.tourismthailand.org/Attraction/ko-chang'],'Берег Кай-Бэй на Ко Чанге; старая отдельная группа «Ко Чанг, Трат» дублировала регион.');
 use(['ban-phe-pier'],'Районг','Бан Пхе',[docs.samet],'Материковый пирс отправления на Ко Самет; не точка острова.');
 use(['parom-do-heyhe'],'Хэйлунцзян','Переправа Благовещенск — Хэйхэ',[docs.river],'Трансграничная часть поездки; исходная страна и метка сохранены, подпись не утверждает порт посадки.');
 const fallbackRegions={
  'Приморье':'Приморский край','Горный Алтай':'Республика Алтай','Ко Чанг, Ко Куд и Трат':'Трат','Ко Чанг, Трат':'Трат','Байкал (Иркутская область)':'Иркутская область','Москва и область':'Московская область'
 };
 function describe(p){
  const country=p.страна||'';
  const override=O[p.якорь];
  const baseLocal=(p.пункт||p.город||'').trim();
  const baseRegion=(p.рег||'').trim();
  const region=override?.region||localDefaults[country]?.[baseLocal]||fallbackRegions[baseRegion]||baseRegion||unassigned;
  const locality=override?.locality||baseLocal||localUnknown;
  return {country,region,locality,reviewed:!!override,sources:override?.sources||[],memo:override?.memo||''};
 }
 function legacyScope(c,rows){
  const country=c.страна;
  const label=c.имя;
  const scoped=rows.filter(p=>p.страна===country);
  const oldRegion=({'Ко Чанг и Ко Куд':'Трат','Абшерон':'Абшеронский район','Ливадия':'Приморский край'})[label];
  const exact=scoped.map(p=>p.geo||describe(p)).find(g=>g.locality===label||g.locality.startsWith(label+' ('));
  if(exact)return {region:exact.region,town:exact.locality};
  const match=oldRegion||scoped.map(p=>p.geo||describe(p)).find(g=>g.region===label)?.region;
  if(match)return {region:match,town:''};
  // Legacy permalink still opens a useful region if every old record was relabelled.
  const former=scoped.find(p=>p.гор===label||p.город===label);
  return former?{region:(former.geo||describe(former)).region,town:''}:{region:'',town:''};
 }
 return Object.freeze({describe,legacyScope,overrides:Object.freeze(O),unassigned,localUnknown});
});
