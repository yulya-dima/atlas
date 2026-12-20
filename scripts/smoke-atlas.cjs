/* Real Chromium smoke test using only Node's standard library and an isolated browser.
 * External analytics, tiles, fonts and other remote services are not used in this test.
 */
'use strict';
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const root = path.join(__dirname,'..');
const overlayPath=process.env.ATLAS_GEODATA_SMOKE_OVERLAY;
const fixtureSlug=process.env.ATLAS_GEODATA_SMOKE_SLUG;
const realGeoSlugs=(process.env.ATLAS_GEODATA_SMOKE_SLUGS||'').split(',').filter(Boolean);
const unchangedSlug=process.env.ATLAS_GEODATA_SMOKE_UNCHANGED;
const reviewedUnlocated=(process.env.ATLAS_GEODATA_SMOKE_UNLOCATED||"").split(",").filter(Boolean);
const validSlug=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9-]*$/.test(v);
if([...realGeoSlugs,...reviewedUnlocated].some(s=>!validSlug(s))||(unchangedSlug&&!validSlug(unchangedSlug)))throw Error('Invalid Atlas test slug');
const overlay=overlayPath?fs.realpathSync(overlayPath):null;
if(overlay && (path.dirname(overlay)!==fs.realpathSync(os.tmpdir()) || !path.basename(overlay).startsWith('atlas-geodata-smoke-') || !/^[a-z0-9][a-z0-9-]*$/.test(fixtureSlug||''))) throw Error('Invalid isolated test overlay');
const edge = [process.env.ATLAS_CHROME,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/chromium','/usr/bin/google-chrome'].find(bin => bin && fs.existsSync(bin));
if (!edge) throw Error('A Chromium browser is required; set ATLAS_CHROME to its executable.');
const sleep = n => new Promise(resolve => setTimeout(resolve, n));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css',
  '.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg'};

async function until(test, name, timeout=8000){
  const limit=Date.now()+timeout;
  let error;
  while(Date.now()<limit){
    try {const value=await test(); if(value)return value;} catch(e){error=e;}
    await sleep(100);
  }
  throw Error('Timeout: '+name+(error?' ('+error.message+')':''));
}

class CDP {
  constructor(url){
    this.ws = new WebSocket(url);
    this.ready = new Promise((resolve,reject) => {
      this.ws.addEventListener('open',resolve,{once:true});
      this.ws.addEventListener('error',reject,{once:true});
    });
    this.serial=0;
    this.pending=new Map();
    this.ws.addEventListener('message',e=>{
      const msg=JSON.parse(e.data), cb=this.pending.get(msg.id);
      if(!cb)return;
      this.pending.delete(msg.id);
      if (msg.error) cb.reject(Error(msg.error.message)); else cb.resolve(msg.result);
    });
  }
  async send(method,params={}){
    await this.ready;
    const id=++this.serial;
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{this.pending.delete(id);reject(Error('CDP timeout: '+method));},6000);
      this.pending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v);},reject:e=>{clearTimeout(timer);reject(e);}});
      this.ws.send(JSON.stringify({id,method,params}));
    });
  }
  async eval(expression){
    const res=await this.send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});
    if (res.exceptionDetails) throw Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    return res.result.value;
  }
}

async function main(){
  const profileRoot=fs.realpathSync(os.tmpdir());
  const profile=fs.mkdtempSync(path.join(profileRoot,'atlas-edge-'));
  const server=http.createServer((req,res)=>{
    const u=new URL(req.url,'http://127.0.0.1');
    const files=/^\/atlas\/(?:(?:g|m|v|k|p|tuktuk|vendor\/(?:leaflet(?:\/images)?|markercluster))\/)?[A-Za-z0-9_.-]*$/;
    if(!files.test(u.pathname) || u.pathname.includes('..') || !/^(?:GET|HEAD)$/.test(req.method)){res.writeHead(404).end();return;}
    const relative=u.pathname.slice('/atlas/'.length);
    const target=!relative || relative.endsWith('/') ? relative+'index.html' : relative;
    const primary=path.resolve(root,target), fixture=overlay&&path.resolve(overlay,target);
    if(!primary.startsWith(root+path.sep) || (fixture&&!fixture.startsWith(overlay+path.sep)) || !mime[path.extname(primary)]){res.writeHead(404).end();return;}
    const file=fixture&&fs.existsSync(fixture)?fixture:primary;
    let stat;
    try{stat=fs.statSync(file);}catch(_) {res.writeHead(404).end();return;}
    if(!stat.isFile()){res.writeHead(404).end();return;}
    res.setHeader('content-type',mime[path.extname(file)]);
    res.setHeader('content-length',stat.size);
    if(req.method==='HEAD'){res.end();return;}
    fs.createReadStream(file).pipe(res);
  });
  let child, b;
  try{
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
    const origin='http://127.0.0.1:'+server.address().port+'/atlas/';
    child=spawn(edge,['--headless=new','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0',
      '--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-default-apps',
      '--disable-sync','--disable-component-update','--no-proxy-server',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost',
      '--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
    let launchError;
    child.once('error',error=>{launchError=error;});
    const port=await until(()=>{
      if(launchError)throw launchError;
      const file=path.join(profile,'DevToolsActivePort');
      if(fs.existsSync(file))return fs.readFileSync(file,'utf8').split(/\r?\n/)[0];
      if(child.exitCode!==null && child.exitCode!==0)throw Error('Chromium exited: '+child.exitCode);
      return null;
    },'isolated Chromium',12000);
    const target=await until(async()=>{
      const reply=await fetch('http://127.0.0.1:'+port+'/json/list');
      return (await reply.json()).find(t=>t.type==='page');
    },'Chromium page');
    b=new CDP(target.webSocketDebuggerUrl);
    await b.send('Page.enable');
    await b.send('Network.enable');
    await b.send('Network.setBlockedURLs',{urls:['https://*']});
    await b.send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
    const ready="document.readyState==='complete'";
    const nav=async (rel,final=rel.split('#')[0])=>{
      const u=new URL(rel,origin);
      const targetUrl=new URL(final,origin);
      await b.send('Page.navigate',{url:u.href});
      await until(()=>b.eval(ready+' && location.pathname==='+JSON.stringify(targetUrl.pathname)),'page '+rel);
    };
    const sel=(slug)=>"document.querySelector('#list [data-i=\"'+D.find(p=>p.якорь==="+JSON.stringify(slug)+").i+'\"]')!==null";
    const runQuery=async q=>b.eval("(function(){const input=document.querySelector('#q');input.value="+JSON.stringify(q)+";input.dispatchEvent(new Event('input',{bubbles:true}));return document.querySelector('#list').textContent;})()");
    const mapVisible="document.body.dataset.tab==='map' && getComputedStyle(document.querySelector('.side')).display!=='none'";
    const card="document.querySelector('#card')";
    await nav('');
    await until(()=>b.eval("document.querySelector('#draftinfo').textContent.includes('736')"),'index rendered');
    assert(await b.eval("document.querySelector('#findPlace').click(); document.activeElement.id==='q'"));
    assert(await b.eval("location.hash==='#q' && !!document.querySelector('#tools') && !!document.querySelector('#plates')"));
    for(const [q,slug] of [['Jomtien','plyazh-dzhomten'],['Джомтьен','plyazh-dzhomten'],['Terminal 21','terminal-21'],['Терминл 21','terminal-21']]){
      await runQuery(q);
      assert(await b.eval(sel(slug)),'Search '+q);
    }
    assert(await b.eval("!document.querySelector('#searchStatus').hidden"));
    assert.match(await runQuery('qzzxwv234 yqzxv567'),/Ничего не нашлось/);
    await until(()=>b.eval("document.querySelector('#seenA').textContent==='107'"),'old total visible');
    assert(await b.eval("document.querySelector('#seenDay').hidden && document.querySelector('#seenDate').textContent.includes('28.11.2026')"));
    console.log('PASS mobile homepage: CTA, four search inputs, fuzzy notice, no results and old counter');
    for(const slug of ['rynok-meklong','rynok-na-relsah-mekhlong']){
      await nav('#'+slug);
      await until(()=>b.eval(mapVisible+' && '+card+".querySelector('h2')?.textContent.includes('Мэклонг')"),slug+' map card');
      assert(await b.eval(card+".textContent.includes('Точный вход не подтверждён') && !"+card+".querySelector('[data-copy-taxi]')"));
      assert(await b.eval(card+".querySelectorAll('a[href*=\"youtu.be\"]').length===2"));
    }
    await nav('m/rynok-na-relsah-mekhlong.html','m/rynok-meklong.html');
    assert(await b.eval("document.body.textContent.includes('160 бат') && document.body.textContent.includes('120 бат')"));
    await nav('m/plyazh-dzhomten.html');
    await b.eval("document.querySelector('a[href=\"../#plyazh-dzhomten\"]').click()");
    await until(()=>b.eval("location.hash==='#plyazh-dzhomten' && "+mapVisible+' && '+card+".querySelector('h2')?.textContent==='Пляж Джомтьен'"),'static map link');
    assert(await b.eval(card+".querySelector('a[href*=\"destination=\"]')!==null"));
    console.log('PASS mobile old/new market hashes and static alias; static Jomtien opens map');
    await nav('#restoran-medalon');
    await until(()=>b.eval(card+".textContent.includes('Мухаммеда Нахчывани')"),'precise restaurant');
    assert(await b.eval(card+".querySelector('a[href*=\"destination=40.383101,49.826198\"]')!==null"));
    await b.eval("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText(v){return new Promise(resolve=>{window.testCopy=()=>{window.copiedValue=v;resolve()}})}}});document.querySelector('#card [data-copy-taxi]').click()");
    assert(await b.eval("document.querySelector('#card [data-copy-taxi]').disabled && !document.querySelector('#card [data-copy-taxi]').parentElement.querySelector('[data-copy-status]').textContent"));
    await b.eval("window.testCopy()");
    await until(()=>b.eval("window.copiedValue==='40.383101,49.826198' && document.querySelector('#card [data-copy-taxi]').parentElement.querySelector('[data-copy-status]').textContent.includes('Координаты скопированы')"),'clipboard resolution');
    for(const api of ["{writeText:()=>Promise.reject(Error('denied'))}","undefined"]){
      await b.eval("Object.defineProperty(navigator,'clipboard',{configurable:true,value:"+api+"}); document.querySelector('#card [data-copy-taxi]').click()");
      await until(()=>b.eval("document.querySelector('#card [data-copy-taxi]').parentElement.querySelector('[data-copy-status]').textContent.includes('Скопируйте координаты вручную: 40.383101,49.826198')"),'clipboard manual fallback');
    }
    const stillUnmapped=await b.eval('D.find(p=>!AtlasUI.hasPoint(p))?.якорь');
    for(const slug of ['makashnitsa',stillUnmapped].filter(Boolean)){
      await nav('#'+slug);
      await until(()=>b.eval(card+".querySelector('h2')?.textContent===D.find(p=>p.якорь==="+JSON.stringify(slug)+").название"),'location '+slug);
      assert(await b.eval(card+".querySelector('a[href*=\"destination=\"], [data-copy-taxi]')===null"));
    }
    console.log('PASS exact, approximate and unknown locations; clipboard pending, resolved, rejected and missing');
    if(!overlay){
      await nav('m/aeroport-tolmachevo.html');
      await b.eval("document.querySelector('a[href=\"../g/novosibirsk.html\"]').click()");
      await until(()=>b.eval("location.pathname.endsWith('/g/novosibirsk.html') && document.querySelector('h1')?.textContent.includes('Новосибирск')"),'Novosibirsk group');
      assert(await b.eval("!!document.querySelector('a[href=\"../m/restoran-hochu-puri.html\"]')"));
      await nav('m/fruktovaya-plantatsiya-fruit-garden.html');
      assert(await b.eval("!!document.querySelector('a[href=\"../g/pattayya.html\"]')"));
      await nav('m/seven-eleven.html');
      assert(await b.eval("!!document.querySelector('a[href*=\"3FudmedeqIQ\"]') && !document.querySelector('.player').dataset.src.includes('4ab274cf1e249a12c0dc21a2bf8f9718')"));
      await nav('v/3FudmedeqIQ.html');
      assert(await b.eval("!!document.querySelector('a[href*=\"456239025\"]') && !document.querySelector('a[href*=\"4ab274cf1e249a12c0dc21a2bf8f9718\"]')"));
      console.log('PASS mobile repaired city links and correct 7-Eleven episode links');
      await nav('#v-E6TqqdQO0_U');
      await until(()=>b.eval("document.body.dataset.tab==='list' && !!document.querySelector('#clearvid')"),'video collection opens the mobile list');
      const count = await b.eval("document.querySelectorAll('#list [data-i]').length");
      assert(count>1);
      await b.eval("document.querySelector('#nopt').click()");
      assert(await b.eval("!!document.querySelector('#clearnopt') && document.querySelectorAll('#list [data-i]').length>0"));
      await b.eval("document.querySelector('#clearnopt').click()");
      assert.equal(await b.eval("document.querySelectorAll('#list [data-i]').length"),count);
      await b.eval("document.querySelector('#list [data-i]').click()");
      const share=await b.eval('location.hash');
      assert.match(share,/^#v-E6TqqdQO0_U~/);
      await b.send('Page.reload',{ignoreCache:true});
      await until(()=>b.eval("document.readyState==='complete' && S.video==='E6TqqdQO0_U' && S.sel.якорь===location.hash.split('~')[1]"),'video plus selected place survive reload');
      await b.eval("document.querySelector('#clearvid').click()");
      assert.equal(await b.eval('location.hash'),'#all');
      await b.send('Page.reload',{ignoreCache:true});
      await until(()=>b.eval("document.readyState==='complete' && !S.video && !S.nopt && filtered().length===736 && document.querySelectorAll('#list [data-i]').length===736"),'clear video survives reload');
      await b.eval("history.back()");
      await until(()=>b.eval("location.hash.startsWith('#v-E6TqqdQO0_U~') && S.video==='E6TqqdQO0_U'"),'browser Back restores episode scope and selection');
      console.log('PASS mobile video collection: missing-place chip, shared selection, clearing, reload and Back');
    }
    const checkSlugs=[...new Set([...realGeoSlugs,...(overlay?[fixtureSlug]:[])])];
    const datasetPath=overlay&&fs.existsSync(path.join(overlay,'index.html'))?path.join(overlay,'index.html'):path.join(root,'index.html');
    const data=JSON.parse(fs.readFileSync(datasetPath,'utf8').match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1]);
    const noRoute='a[href*="destination="],a[href*="rtext="],a[href*="appmetrica.yandex.com/route"],[data-atlas-copy]';
    const find=p=>data.find(q=>q.якорь===p);
    for(const slug of checkSlugs){
      const sampled=find(slug);
      assert(sampled?.геопроверка && sampled.точность==='точно','Approved geodata '+slug);
      assert(!Object.hasOwn(sampled.геопроверка,'verificationNote'),'raw evidence stays outside public HTML');
      await nav('#'+slug);
      await until(()=>b.eval(mapVisible+' && '+card+".querySelector('h2')?.textContent==="+JSON.stringify(sampled.название)),'verified point on Atlas '+slug);
      if(sampled.адрес)assert(await b.eval(card+'.textContent.includes('+JSON.stringify(sampled.адрес)+')'));
      const destination='a[href*="destination='+sampled.lat+','+sampled.lng+'"]';
      if(sampled.геопроверка.historical){
        assert(await b.eval('!'+card+'.querySelector('+JSON.stringify(noRoute)+')'));
        assert(await b.eval(card+".textContent.includes('Архивная точка')"));
      }else if(sampled.геопроверка.access==='map'){
        assert(await b.eval('!'+(card)+'.querySelector('+JSON.stringify(noRoute)+')'));
        assert(await b.eval('!!'+(card)+'.querySelector('+JSON.stringify('a[href*="maps/search/?api=1"]')+')'));
      }else{
        assert(await b.eval('!!'+(card)+'.querySelector('+JSON.stringify(destination)+')'));
        if(sampled.геопроверка.access==='walk'){
          assert(await b.eval('!!'+(card)+'.querySelector('+JSON.stringify('a[href*="travelmode=walking"]')+')'));
          assert(await b.eval('!'+(card)+'.querySelector('+JSON.stringify('a[href*="rtt=auto"],[data-copy-taxi]')+')'));
        }
      }
      const note=sampled.геопроверка.displayNote;
      if(note){
        assert(await b.eval(card+'.querySelector("p.review").textContent.includes('+JSON.stringify(note)+')'));
        if(sampled.отзыв)assert(await b.eval('!'+card+'.querySelector("details").open && '+card+'.querySelector("details").textContent.includes('+JSON.stringify(sampled.отзыв)+')'));
      }
      await nav('m/'+slug+'.html');
      assert(await b.eval("document.querySelector('h1').textContent==="+JSON.stringify(sampled.название)));
      if(sampled.адрес)assert(await b.eval('document.body.textContent.includes('+JSON.stringify(sampled.адрес)+')'));
      const stored=await b.eval('JSON.parse(document.querySelector(\'script[type="application/ld+json"]\').textContent).geo');
      assert.deepEqual([stored.latitude,stored.longitude],[sampled.lat,sampled.lng]);
      if(sampled.геопроверка.historical){
        assert(await b.eval('!document.querySelector('+JSON.stringify(noRoute)+')'));
        assert(await b.eval("document.body.textContent.includes('Архивная точка')"));
      }else if(sampled.геопроверка.access==='map'){
        assert(await b.eval('!'+('document')+'.querySelector('+JSON.stringify(noRoute)+')'));
        assert(await b.eval('!!'+('document')+'.querySelector('+JSON.stringify('a[href*="maps/search/?api=1"]')+')'));
      }else{
        assert(await b.eval('!!'+('document')+'.querySelector('+JSON.stringify(destination)+')'));
        if(sampled.геопроверка.access==='walk'){
          assert(await b.eval('!!'+('document')+'.querySelector('+JSON.stringify('a[href*="travelmode=walking"]')+')'));
          assert(await b.eval('!'+('document')+'.querySelector('+JSON.stringify('a[href*="rtt=auto"],[data-copy-taxi]')+')'));
        }
      }
      if(note)assert(await b.eval("document.querySelector('meta[name=description]').content==="+JSON.stringify(note)));
      console.log('PASS '+(overlay?'isolated':'reviewed')+' location on mobile index and standalone card: '+slug);
    }
    for(const unlocatedSlug of [...reviewedUnlocated,...(unchangedSlug?[unchangedSlug]:[])]){
      const notPinned=find(unlocatedSlug);
      assert(notPinned&&!Number.isFinite(notPinned.lat)&&!Number.isFinite(notPinned.lng));
      assert(unlocatedSlug===unchangedSlug?!notPinned.геопроверка:!!notPinned.геопроверка&&(!!notPinned.источник_адреса||notPinned.геопроверка.unlocated===true));
      await nav('#'+unlocatedSlug);
      await until(()=>b.eval(card+".querySelector('h2')?.textContent==="+JSON.stringify(notPinned.название)),'point not confirmed '+unlocatedSlug);
      assert(await b.eval('!'+card+'.querySelector('+JSON.stringify(noRoute)+')'));
      await nav('m/'+unlocatedSlug+'.html');
      assert(await b.eval('!document.querySelector('+JSON.stringify(noRoute)+')'));
      console.log('PASS unlocated place has no route in both views: '+unlocatedSlug);
    }
    if(!overlay){
      await nav('#metro-baku');
      await until(()=>b.eval("typeof AtlasMaps==='object' && typeof L==='object' && !!LM && !!document.querySelector('.atlas-map-status')"),'local map dependencies');
      await b.eval("LM.eachLayer(x=>{if(x instanceof L.TileLayer){x.fire('loading');x.fire('tileerror');}}); true");
      assert(await b.eval("!document.querySelector('.atlas-map-status').hidden && !!document.querySelector('#card a[href*=\"travelmode=walking\"]')"));
      await nav('g/pattayya.html');
      await until(()=>b.eval("!!document.querySelector('#gmap.leaflet-container') && !!document.querySelector('.atlas-map-status')"),'standalone city map with local dependencies');
      await b.send('Emulation.setDeviceMetricsOverride',{width:1280,height:850,deviceScaleFactor:1,mobile:false});
      await nav('#v-E6TqqdQO0_U');
      await until(()=>b.eval("S.video==='E6TqqdQO0_U' && document.querySelectorAll('#list [data-i]').length===24"),'desktop episode collection');
      assert(await b.eval("document.documentElement.scrollWidth <= innerWidth+2 && !!document.querySelector('#lmap.leaflet-container')"));
      await b.eval("document.querySelector('#clearvid').click()");
      assert(await b.eval("location.hash==='#all' && document.querySelectorAll('#list [data-i]').length===736"));
      console.log('PASS local map layer, tile outage feedback, city map and desktop list with 736 places');
    }
  } finally {
    if(b){try{await b.send('Browser.close');}catch(_){} b.ws.close(); await sleep(600);}
    if(child && child.exitCode===null){child.kill();await sleep(600);}
    server.closeAllConnections();
    server.close();
    const resolved=fs.realpathSync(profile);
    if(path.dirname(resolved)===profileRoot && path.basename(resolved).startsWith('atlas-edge-')){
      try {fs.rmSync(resolved,{recursive:true,force:true,maxRetries:5,retryDelay:250});}
      catch(e){console.warn('Temporary browser profile not removed:',e.code||e.message);}
    }
  }
}

main().catch(error=>{console.error(error.stack || error.message);process.exitCode=1;});
