/* Atlas: exact coordinates only from a reviewed list of public places. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const {randomUUID} = require('node:crypto');
const {hasPoint, exactPoint, historicalPoint} = require('../atlas-ui.js');
const root = path.join(__dirname, '..');
const sourceKeys = ['slug','lat','lon','address','sourceUrls','verificationNote'];
const optionalKeys = ['displayName','displayNote','historical'];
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
function inputPlan(html,input) {
  const catalogue=indexData(html);
  if(!Array.isArray(input))throw Error('Input must be an array of reviewed places');
  const current=new Map(catalogue.records.map(r=>[r.value.якорь,r]));
  const taken=new Map();
  for(const {value:p} of catalogue.records)if(exactPoint(p)) {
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
      if(approxArea(p))throw Error('A city/district is an area, not an exact route destination');
      if(!Number.isFinite(row.lat)||!Number.isFinite(row.lon)||Math.abs(row.lat)>90||Math.abs(row.lon)>180||(!row.lat&&!row.lon))throw Error('Invalid numeric latitude/longitude');
      if(countryBounds[p.страна]&&!countryBounds[p.страна](row))throw Error('Coordinate is far outside the stated country; verify values');
      const address=safeText(row.address,'public address',300,4);
      const verificationNote=safeText(row.verificationNote,'verification note linking the Atlas record to this venue',1000,18);
      if(!Array.isArray(row.sourceUrls)||!row.sourceUrls.length||row.sourceUrls.length>12)throw Error('Supply public source URL(s) identifying the exact venue');
      const sourceUrls=[...new Set(row.sourceUrls.map(publicSource))];
      if(sourceUrls.every(isGenericSearch))throw Error('A search result URL alone is not evidence of this exact venue');
      const displayName=Object.hasOwn(row,'displayName')?safeText(row.displayName,'reviewed display name',150,3):null;
      const displayNote=Object.hasOwn(row,'displayNote')?safeText(row.displayNote,'reviewed display note',500,12):null;
      if(displayName&&!displayNote)throw Error('A corrected label needs a reviewed displayNote explaining the correction');
      if(Object.hasOwn(row,'historical')&&typeof row.historical!=='boolean')throw Error('historical must be boolean');
      const originalName=p.геопроверка?.originalName||p.название;
      if(/(?:[A-Za-z]:[\\/]|file:\/\/|sandbox:|\/(?:tmp|mnt)\/)/i.test([displayName,displayNote].join(' ')))throw Error('Public display text must not contain local file paths');
      const sameVenue=[...verificationNote.matchAll(/\bsameVenueAs:([a-z0-9][a-z0-9-]*)\b/g)].map(m=>m[1]);
      if(sameVenue.length>1)throw Error('Use one canonical slug with sameVenueAs');
      const proof={sourceUrls,...(sameVenue.length?{sameVenueAs:sameVenue[0]}:{}),...(displayName?{displayName,originalName}:{}),...(displayNote?{displayNote}:{}),...(row.historical?{historical:true}:{})};
      if(hasPoint(p)){
        if(exactPoint(p)&&p.lat===row.lat&&p.lng===row.lon&&p.адрес===address&&JSON.stringify(p.геопроверка)===JSON.stringify(proof)){
          skipped.push(row.slug); continue;
        }
        throw Error('A coordinate already exists; this importer never overwrites it');
      }
      if(p.адрес&&p.адрес!==address)throw Error('An existing address differs; reconcile before import');
      const updated={...p,lat:row.lat,lng:row.lon,примерно:false,точность:'точно',адрес:address,геопроверка:proof};
      if(displayName){
        updated.название=displayName;
        if(originalName!==displayName)updated.псевдонимы=[...new Set([...(p.псевдонимы||[]),originalName])];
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
  for(const {original,updated} of [...planned].sort((a,b)=>b.original.start-a.original.start)){
    data=data.slice(0,original.start)+json(updated)+data.slice(original.end);
  }
  const refreshed=html.slice(0,catalogue.start)+data+html.slice(catalogue.start+catalogue.text.length);
  const before=summarize(catalogue.records.map(r=>r.value));
  const after=summarize(indexData(refreshed).records.map(r=>r.value));
  if(before.total!==after.total||before.missing-after.missing!==planned.length||after.exact-before.exact!==planned.length)throw Error('Unexpected catalogue delta; no files written');
  return {before,after,index:refreshed,planned,skipped,cities:catalogue.cities};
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

function placeHtml(h,p) {
  if(!p.геопроверка||!exactPoint(p))return h;
  const ll=p.lat+','+p.lng, y=p.lng+','+p.lat;
  const sources=p.геопроверка.sourceUrls.map(url=>{
    const checked=publicSource(url);
    return '<li><a href="'+esc(checked)+'" rel="noopener">'+esc(new URL(checked).hostname.replace(/^www\./,''))+'</a></li>';
  }).join('');
  const copy='<button class="btn" type="button" data-atlas-copy="'+ll+'"'+(p.страна==='Россия'?'':' data-copy-taxi="true"')+
    ' hidden>'+(p.страна==='Россия'?'Скопировать координаты':'🚕 Для такси Grab / Bolt')+'</button><span data-copy-status role="status"></span>';
  const yTaxi=p.страна==='Россия'
    ? '<a class="btn" href="https://3.redirect.appmetrica.yandex.com/route?end-lat='+p.lat+'&amp;end-lon='+p.lng+'&amp;appmetrica_tracking_id=1178268795219780156">🚕 Такси Яндекс Go</a>' : '';
  const actions=historicalPoint(p)
    ? '<p class="muted">Архивная точка из ролика. Маршрут и такси отключены.</p><div class="btns"><a class="btn" href="../#'+esc(p.якорь)+'">На карте атласа</a></div>'
    : '<div class="muted">'+ll+'</div><div class="btns">'+
      '<a class="btn" href="https://www.google.com/maps/search/?api=1&amp;query='+encodeURIComponent(ll)+'">Google Карты</a>'+
      '<a class="btn" href="https://yandex.ru/maps/?pt='+y+'&amp;z=16&amp;l=map">Яндекс Карты</a>'+
      '<a class="btn" href="https://2gis.ru/geo/'+y+'">2ГИС</a>'+
      '<a class="btn" href="../#'+esc(p.якорь)+'">На карте атласа</a></div><div class="btns">'+
      '<a class="btn" href="https://yandex.ru/maps/?rtext=~'+ll+'&amp;rtt=auto">🧭 Маршрут в Яндексе</a>'+
      '<a class="btn" href="https://www.google.com/maps/dir/?api=1&amp;destination='+ll+'">🧭 Маршрут в Google</a>'+
      yTaxi+copy+'</div>';
  const content=where+'<p><b>'+esc(p.адрес)+'</b></p>'+actions+'<details><summary>Источники координат</summary><ul>'+sources+'</ul></details></div>';
  h=reviewedStandalone(h,p);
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
    obj.address={...obj.address,'@type':'PostalAddress',streetAddress:p.адрес};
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
  return h.replace(/(<a\b[^>]*\bhref="\.\.\/m\/([a-z0-9][a-z0-9-]*)\.html"[^>]*>[\s\S]*?<\/a>)(\s*<span class="muted">— с 0:00[^<]*<\/span>)?/g,
    (full,anchor,slug,time)=>{
      const p=bySlug.get(slug);
      if(!p)return full;
      const text=p.геопроверка.displayName?revisedLabel(anchor,esc(p.геопроверка.originalName),esc(p.название)):anchor;
      return text+(time&&p.геопроверка.displayNote?time.replace('— с 0:00','— ссылка с начала ролика'):time||'');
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

function cityMembers(places,city){
  return places.filter(p=>p.гор===city.имя&&p.страна===city.страна&&exactPoint(p)&&p.геопроверка);
}
function cityHtml(h, places, city) {
  const markers=cityMembers(places,city);
  if(!markers.length)return h;
  const layer=/(\bvar\s+t\s*=\s*)(\[\[[^\r\n]*?\]\]|\[\])(?=\s*[,;])/g;
  if([...h.matchAll(layer)].length!==1)throw Error('City map layer not found: '+city.слаг);
  return h.replace(layer,(full,prefix,payload)=>{
    const before=JSON.parse(payload), after=[...before];
    for(const p of markers){
      const pin=[p.lat,p.lng,p.название+(historicalPoint(p)?' · архив':''),p.якорь];
      const i=after.findIndex(row=>row[3]===p.якорь);
      if(i<0)after.push(pin);else after[i]=pin;
    }
    return JSON.stringify(before)===JSON.stringify(after)?full:prefix+json(after);
  });
}

function planFiles(input,workspace=root) {
  const place=(file)=>{
    const loc=path.join(workspace,file), real=fs.realpathSync(loc), base=fs.realpathSync(workspace);
    if(!real.startsWith(base+path.sep)||!fs.lstatSync(loc).isFile())throw Error('Not a regular Atlas file: '+file);
    return {file,loc,before:fs.readFileSync(loc,'utf8')};
  };
  const entry=place('index.html'), plan=inputPlan(entry.before,input);
  const files=[];
  if(plan.planned.length){
    files.push({...entry,after:plan.index});
    for(const {updated:p} of plan.planned){
      const doc=place('m/'+p.якорь+'.html');
      files.push({...doc,after:placeHtml(doc.before,p)});
    }
    const imported=plan.planned.map(row=>row.updated);
    for(const city of plan.cities){
      if(!cityMembers(imported,city).length)continue;
      const doc=place('g/'+city.слаг+'.html');
      files.push({...doc,after:reviewedLinks(cityHtml(doc.before,imported,city),cityMembers(imported,city))});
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
  if(!['plan','apply'].includes(cmd)||args.length!==2||args[0]!=='--input')throw Error('Use inventory | candidates [--start N --end N] | plan --input FILE | apply --input FILE');
  const plan=planFiles(JSON.parse(fs.readFileSync(args[1],'utf8').replace(/^\uFEFF/,'')));
  if(cmd==='apply')writeFiles(plan.files);
  console.log(JSON.stringify({mode:cmd,before:plan.before,after:plan.after,applied:cmd==='apply'?plan.planned.length:0,
    candidates:plan.planned.map(x=>x.updated.якорь),unchanged:plan.skipped,files:plan.files.map(f=>f.file)},null,2));
}
module.exports={indexData,candidates,inputPlan,summarize,placeHtml,cityHtml,cityMembers,reviewedLinks,reviewedVideos,planFiles,writeFiles};
if(require.main===module){
  try{cli(process.argv.slice(2));}catch(e){console.error(e.message);process.exitCode=1;}
}
