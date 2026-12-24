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
  '.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};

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
    const files=/^\/atlas\/(?:(?:g|m|v|k|p|tuktuk|guide(?:\/(?:photos|rubrics-media|vendor(?:\/images)?))?|vendor\/(?:leaflet(?:\/images)?|markercluster))\/)?[A-Za-z0-9_.-]*$/;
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

    // New homepage, same underlying 737 records and geographic grouping.
    await nav('guide/','guide/rubrics.html');
    await until(()=>b.eval("document.querySelector('#contents .rubric') && typeof PLACES!=='undefined'"),'rubric page');
    assert(await b.eval("PLACES.length===737 && document.querySelector('#country').value==='Таиланд' && document.querySelector('#region').value==='Чонбури' && document.querySelector('#city').value==='Паттайя'"));
    assert(await b.eval("document.documentElement.scrollWidth <= innerWidth+2 && !!document.querySelector('[data-rubric=food]')"));
    await b.eval("document.querySelector('[data-rubric=how]').click()");
    assert(await b.eval("document.querySelector('#reading').textContent.includes('Цены указаны на дату нашей съёмки. Входы, адреса и расписание транспорта перед поездкой лучше проверить.') && !document.querySelector('#reading').textContent.includes('Пустые тематические рубрики')"));
    await b.eval("document.querySelector('#reading [data-back]').click()");
    await until(()=>b.eval("navView.type==='home'"),'how to contents restored');
    await b.eval("document.querySelector('[data-rubric=food]').click()");
    assert(await b.eval("document.querySelector('[data-place=kafe-kiss-fud-end-drink-dzhomten]')!==null"));
    await b.eval("document.querySelector('[data-place=kafe-kiss-fud-end-drink-dzhomten]').click()");
    assert(await b.eval("document.querySelector('#reading').textContent.includes('130 бат') && !!document.querySelector('#reading a[href*=\"FwCqCPgDPD4\"]') && !!document.querySelector('#reading a[href*=\"destination=12.8985517\"]')"));
    await b.eval("document.querySelector('#reading [data-back]').click()");
    await until(()=>b.eval("navView.type==='category' && navView.id==='food' && !!document.querySelector('#reading [data-back]')"),'list restored');
    await b.eval("document.querySelector('#reading [data-back]').click()");
    await until(()=>b.eval("navView.type==='home' && !!document.querySelector('#contents .rubric')"),'contents restored');
    await b.eval("document.querySelector('#country').value='Китай';document.querySelector('#country').dispatchEvent(new Event('change'))");
    assert(await b.eval("document.querySelector('#city').value==='Хэйхэ' && cityPlaces().length===11 && PLACES.filter(p=>p.country===\"Китай\").length===12 && !document.querySelector('[data-rubric=beaches]')"));
    assert(await b.eval("document.documentElement.scrollWidth <= innerWidth+2"));
    assert(await b.eval("PLACES.filter(p=>p.blocked).length===2 && PLACES.filter(p=>p.blocked).every(p=>!p.photo&&!p.atlas&&!p.safeRoute&&!p.video.length&&p.lat===null)"));
    await b.send('Emulation.setDeviceMetricsOverride',{width:1280,height:850,deviceScaleFactor:1,mobile:false});
    await nav('guide/rubrics.html');
    await until(()=>b.eval("document.querySelector('#contents .rubric')"),'desktop rubrics');
    assert(await b.eval("document.documentElement.scrollWidth <= innerWidth+2"));
    await nav('guide/?place=kafe-kiss-fud-end-drink-dzhomten');
    await until(()=>b.eval("document.body.classList.contains('story-mode')"),'existing deep-linked story');
    await nav('guide/?place=tsentral-festival');
    await until(()=>b.eval("document.body.classList.contains('story-mode')"),'Central Pattaya article');
    assert(await b.eval("document.body.textContent.includes('333/99 Moo 9') && document.body.textContent.includes('Beach Road') && !!document.querySelector('a[href*=\"centralpattana.co.th\"]')"));
    await nav('guide/?view=classic#routes');
    await until(()=>b.eval("document.querySelector('#route-select').options.length>1"),'existing route catalog');
    console.log('PASS 390/1280; 737 places; 3-level geography; how-to text; restaurant detail, map/video; China 12 (Heihe 11 + international ferry); private/restricted; legacy story and routes.');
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
