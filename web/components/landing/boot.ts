/* Stage detection for the landing page. It runs before first paint, from the root layout, so it has also run when a
   visitor reaches the landing page by a link from another page. live = the WebGL story may run; still = the server-rendered pictures stay
   (reduced motion, save-data, no WebGL, low-end touch devices, and short or zoomed viewports where a one-screen
   pinned stage could not hold the hero copy). With scripts off the page is simply complete, as the still. */
export const STAGE_BOOT = `(()=>{try{var d=document.documentElement,n=navigator,c=n.connection,m=function(q){return matchMedia(q).matches};
var calm=m('(prefers-reduced-motion: reduce)'),gl=false;try{var cv=document.createElement('canvas');gl=!!(cv.getContext('webgl2')||cv.getContext('webgl'))}catch(e){}
var weak=m('(pointer: coarse)')&&((n.deviceMemory||8)<=4||(n.hardwareConcurrency||8)<=4);
var short=innerHeight<620||(innerWidth<1024&&innerHeight<700);
d.dataset.stage=(!calm&&!(c&&c.saveData)&&gl&&!weak&&!short)?'live':'still'}catch(e){}})();`;
