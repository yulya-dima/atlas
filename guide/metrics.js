/* The guide-only counter. Count actual loaded guide pages, not its redirect or QA fixtures. */
(function(){
  'use strict';
  if(location.hostname!=='yulya-dima.github.io'||!location.pathname.startsWith('/atlas/guide/'))return;
  const redirect=/\/guide\/(?:index\.html)?$/.test(location.pathname)&&!location.hash&&(!location.search||/^\?v=[^&]+$/.test(location.search));
  if(redirect||window.__guideMetrikaInitialized)return;
  window.__guideMetrikaInitialized=true;
  const id=115402571, tag='https://mc.yandex.ru/metrika/tag.js?id='+id;
  (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r)return;}k=e.createElement(t);a=e.getElementsByTagName(t)[0];k.async=1;k.src=r;a.parentNode.insertBefore(k,a);})(window,document,'script',tag,'ym');
  // Count visits only; no Webvisor, click maps, form analytics, e-commerce or link event tracking.
  let ref='';try{const u=new URL(document.referrer);ref=u.origin+u.pathname;}catch(_){}
  window.ym(id,'init',{ssr:true,clickmap:false,trackLinks:false,webvisor:false,referrer:ref,url:location.origin+location.pathname,accurateTrackBounce:true});
})();
