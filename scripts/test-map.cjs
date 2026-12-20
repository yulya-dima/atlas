'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {tileUrl,attribution,addTiles}=require('../atlas-map.js');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

test('maps load first-party scripts and CSS with OpenStreetMap attribution',()=>{
  let mapped=0;
  const pages=['index.html',...fs.readdirSync(path.join(root,'g')).filter(f=>f.endsWith('.html')).map(f=>'g/'+f)];
  for(const name of pages){
    const s=read(name);
    if(!s.includes('AtlasMaps.addTiles'))continue;
    mapped++;
    const p=name.startsWith('g/')?'../':'';
    for(const f of ['vendor/leaflet/leaflet.css','vendor/leaflet/leaflet.js','atlas-map.js','atlas-map.css']){
      assert(s.includes('"'+p+f+'"'),name+' missing '+f);
      assert(fs.existsSync(path.join(root,f)));
    }
    assert(!s.includes('unpkg.com/leaflet'),name);
    assert(!s.includes('{s}.tile.openstreetmap.org'),name);
  }
  assert.equal(mapped,15);
  assert.match(attribution,/https:\/\/www\.openstreetmap\.org\/copyright/);
  assert.equal(tileUrl,'https://tile.openstreetmap.org/{z}/{x}/{y}.png');
  for(const lib of ['leaflet','markercluster'])assert(read('vendor/'+lib+'/LICENSE.txt').length>250);
});
test('failed map background has visible feedback but the map layer survives and clears on recovery',()=>{
  const attributes={},status={setAttribute(k,v){attributes[k]=v;}},events={};
  let inserted;
  const layer={on(e,fn){events[e]=fn;return this;},addTo(m){assert.equal(m,map);return this;}};
  const L={tileLayer(u,params){assert.equal(u,tileUrl);assert.equal(params.attribution,attribution);return layer;}};
  const map={getContainer(){return {ownerDocument:{createElement:t=>{assert.equal(t,'p');return status;}},before(p){inserted=p;}};}};
  assert.equal(addTiles(L,map),layer);
  assert.equal(inserted,status);
  assert.equal(attributes.role,'status');
  assert.equal(status.hidden,true);
  events.loading();events.tileerror();
  assert.equal(status.hidden,false);
  events.tileload();assert.equal(status.hidden,true);
  events.tileerror();assert.equal(status.hidden,true);
  events.loading();events.tileerror();assert.equal(status.hidden,false);
});
