/* Stage detection for the landing page. It runs before first paint, from the root layout, so it has also run when a
   visitor reaches the landing page by a link from another page. live = the WebGL story may run; still = the server-rendered pictures stay
   (reduced motion, save-data, no WebGL, low-end touch devices, and short or zoomed viewports where a one-screen
   pinned stage could not hold the copy). A phone keeps about 550 to 750px once the browser's bars are counted, so phones have
   their own limit. Core counts are not used: Safari reports a made-up low number, and the scene lowers its own resolution when slow. With scripts off the page is simply complete, as the still. */
export const STAGE_BOOT = `(()=>{try{var d=document.documentElement,n=navigator,c=n.connection,m=function(q){return matchMedia(q).matches};
var calm=m('(prefers-reduced-motion: reduce)'),gl=false;try{var cv=document.createElement('canvas');gl=!!(cv.getContext('webgl2')||cv.getContext('webgl'))}catch(e){}
var weak=m('(pointer: coarse)')&&(n.deviceMemory||8)<=2;
var short=innerHeight<(innerWidth<600?530:innerWidth<1024?700:620);
d.dataset.stage=(!calm&&!(c&&c.saveData)&&gl&&!weak&&!short)?'live':'still'}catch(e){}})();`;
