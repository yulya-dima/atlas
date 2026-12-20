/* Map base layer and graceful failure message for Atlas. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.AtlasMaps=api;
})(typeof globalThis==='undefined'?this:globalThis,function(){
  'use strict';
  const tileUrl='https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  const attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
  function addTiles(L,map){
    const container=map.getContainer();
    const status=container.ownerDocument.createElement('p');
    status.className='atlas-map-status';
    status.hidden=true;
    status.setAttribute('role','status');
    status.textContent='Фон карты не загрузился. Метки и список мест по-прежнему доступны.';
    container.before(status);
    let sawTile=false;
    const layer=L.tileLayer(tileUrl,{maxZoom:19,attribution});
    layer.on('loading',()=>{sawTile=false;status.hidden=true;});
    layer.on('tileload',()=>{sawTile=true;status.hidden=true;});
    layer.on('tileerror',()=>{if(!sawTile)status.hidden=false;});
    return layer.addTo(map);
  }
  return {tileUrl,attribution,addTiles};
});
