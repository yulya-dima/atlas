'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),raw=fs.readFileSync(path.join(root,'index.html'),'utf8');
const m=raw.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/);
if(!m)throw Error('Atlas data missing');
const rows=JSON.parse(m[1]), meta=Object.fromEntries(rows.map(x=>[x.якорь,[x.тип||'',x.район||'']]));
if(Object.keys(meta).length!==rows.length)throw Error('duplicate place ID');
fs.writeFileSync(path.join(root,'guide','rubrics-meta.js'),'window.ATLAS_RUBRIC_META='+JSON.stringify(meta)+';\n','utf8');
console.log('Rubric metadata:',rows.length);
