(function(){
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var root=document.documentElement,main=document.querySelector('main')||document.body;
  root.classList.add('js-motion');
  /* reading progress (the handbook already has its own) */
  if(!document.getElementById('prog')){
    var bar=document.createElement('div');bar.className='mprog';bar.setAttribute('aria-hidden','true');document.body.appendChild(bar);
    var raf=0,upd=function(){var h=root.scrollHeight-innerHeight;bar.style.transform='scaleX('+(h>0?Math.min(1,scrollY/h):0)+')';};
    addEventListener('scroll',function(){cancelAnimationFrame(raf);raf=requestAnimationFrame(upd);},{passive:true});upd();
  }
  /* back to top (the handbook already has one in its toolbar) */
  if(!document.getElementById('tools')){
    var t=document.createElement('button');t.type='button';t.className='mtop';t.setAttribute('aria-label','Back to top');t.textContent='↑';
    t.addEventListener('click',function(){scrollTo({top:0,behavior:'smooth'});});document.body.appendChild(t);
    addEventListener('scroll',function(){t.classList.toggle('on',scrollY>900);},{passive:true});
  }
  /* blocks ease in as you reach them */
  var sel='.tw,.pw,.cb,.cards,.call,.cli,figure,.diagram,.note,.gotcha,.unv,.warn:not(.b),.flow,ol.steps,dl.gl,.chk,details.faq,.pager';
  var items=[].slice.call(main.querySelectorAll(sel)).filter(function(e){return !e.parentElement.closest(sel);});
  items.forEach(function(el){
    el.classList.add('mv');
    [].forEach.call(el.querySelectorAll('tbody tr'),function(r,i){r.style.setProperty('--r',Math.min(i,14));});
    if(el.matches('ol.steps'))[].forEach.call(el.children,function(li,i){li.style.setProperty('--r',i);});
    if(el.matches('.flow'))[].forEach.call(el.querySelectorAll('span'),function(s,i){s.style.setProperty('--r',i);});
    [].forEach.call(el.querySelectorAll('svg rect[class]'),function(r,i){r.style.setProperty('--k',Math.min(i,30));});
  });
  if(!('IntersectionObserver' in window)){items.forEach(function(e){e.classList.add('mv-in');});}
  else{
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('mv-in');io.unobserve(e.target);}});},{threshold:0.08,rootMargin:'0px 0px -4% 0px'});
    items.forEach(function(e){io.observe(e);});
  }
  /* the contents list follows where you are */
  var side=document.querySelector('.side');
  if(side&&'MutationObserver' in window){
    var mo=new MutationObserver(function(ms){ms.forEach(function(m){var a=m.target;
      if(a.classList&&a.classList.contains('on')&&side.scrollHeight>side.clientHeight){
        var top=a.offsetTop,vis=side.scrollTop;
        if(top<vis+40||top>vis+side.clientHeight-60)side.scrollTo({top:Math.max(0,top-side.clientHeight/3),behavior:'smooth'});}});});
    [].forEach.call(side.querySelectorAll('a'),function(a){mo.observe(a,{attributes:true,attributeFilter:['class']});});
  }
  /* copy buttons confirm */
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.copy,.cp');if(!b)return;
    b.classList.remove('done');void b.offsetWidth;b.classList.add('done');setTimeout(function(){b.classList.remove('done');},900);});
})();
/* ambient ribbons: a faint neon backdrop in the dark theme only (decorative, pauses when hidden, nothing for reduced motion) */
(function(){
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var cv=document.createElement('canvas');cv.className='mribbons';cv.setAttribute('aria-hidden','true');document.body.insertBefore(cv,document.body.firstChild);
  var ctx=cv.getContext&&cv.getContext('2d');if(!ctx)return;
  var R=[{h:74,a:.13,f:1.6,s:.2,y:.2,w:.09,al:.3},{h:150,a:.1,f:2.4,s:-.16,y:.34,w:.07,al:.2},{h:96,a:.12,f:1.2,s:.12,y:.14,w:.06,al:.22}];
  var W=0,H=0,dpr=1,vis=true,mql=window.matchMedia('(prefers-color-scheme: dark)');
  function size(){dpr=Math.min(devicePixelRatio||1,1.5);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
  function dark(){var t=document.documentElement.getAttribute('data-theme');return t?t==='dark':mql.matches;}
  function draw(t){
    ctx.clearRect(0,0,W,H);if(!dark())return;
    ctx.globalCompositeOperation='lighter';ctx.lineWidth=1;
    var sy=Math.min(scrollY,900)*.12;
    R.forEach(function(r,k){for(var j=0;j<16;j++){var o=j/15*2-1;ctx.beginPath();
      for(var i=0;i<=56;i++){var u=i/56,x=u*(W+120)-60,tw=.5+.5*Math.sin(u*3+t*.3*r.s*4+k*1.7);
        var y=H*r.y-sy+H*r.a*Math.sin(u*r.f*3+t*r.s+k)+H*r.a*.5*Math.sin(u*r.f*5.1-t*r.s*1.3+k*2)+o*H*r.w*(.15+tw);
        if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);}
      var e=1-Math.abs(o)*.75;ctx.strokeStyle='hsla('+(r.h+o*14)+',90%,62%,'+Math.min(1,r.al*e*.9)+')';ctx.stroke();}});
    ctx.globalCompositeOperation='source-over';
  }
  size();addEventListener('resize',size);document.addEventListener('visibilitychange',function(){vis=!document.hidden;});
  var t0=performance.now();(function loop(n){if(vis)draw((n-t0)/1000);requestAnimationFrame(loop);})(t0);
})();
