/* Imperial Award · gemeinsame Funktionen (Kopfzeile, Menü, sanfte Einblendungen) */
(function(){
  var hdr=document.querySelector('.hdr');
  function onScroll(){ if(hdr) hdr.classList.toggle('solid', window.scrollY>40 || hdr.hasAttribute('data-solid')); }
  window.addEventListener('scroll',onScroll,{passive:true}); onScroll();

  var btn=document.querySelector('.menu-btn'), nav=document.getElementById('nav');
  if(btn&&nav){
    btn.addEventListener('click',function(){
      var open=nav.classList.toggle('open');
      btn.setAttribute('aria-expanded',open?'true':'false');
      btn.textContent=open?(btn.dataset.close||'Schließen'):(btn.dataset.open||'Menü');
      if(hdr) hdr.classList.add('solid');
    });
    nav.addEventListener('click',function(e){
      if(e.target.closest('a')){nav.classList.remove('open');btn.setAttribute('aria-expanded','false');btn.textContent=(btn.dataset.open||'Menü');}
    });
  }

  // Einblendungen: Elemente sind immer sichtbar, unterhalb des Bildschirms nur leicht versetzt.
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!reduce && 'IntersectionObserver' in window){
    var els=[].slice.call(document.querySelectorAll('.rv'));
    var io=new IntersectionObserver(function(ents){
      ents.forEach(function(en){ if(en.isIntersecting){en.target.classList.remove('pre');io.unobserve(en.target);} });
    },{rootMargin:'0px 0px -8% 0px'});
    els.forEach(function(el){
      var r=el.getBoundingClientRect();
      if(r.top>window.innerHeight){el.classList.add('pre');io.observe(el);}
    });
  }
})();

/* Ruhige Text-Animation: Überschriften blenden Wort für Wort sanft ein (ohne Unschärfe),
   Fließtext folgt mit leichter Verzögerung. Kurz, gleichmäßig, ohne Flackern. */
(function(){
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce||!('IntersectionObserver' in window)) return;
  var heads=[].slice.call(document.querySelectorAll('main h1, main h2, main .eyebrow, main .lead, main .h3x, main .crit-list h3, main .br-card h3, main .pk-card .pk-sub'))
    .filter(function(el){return !el.closest('#story')&&!el.closest('.no-calm');});
  function split(node){
    [].slice.call(node.childNodes).forEach(function(n){
      if(n.nodeType===3){
        var parts=n.textContent.split(/(\s+)/), f=document.createDocumentFragment();
        parts.forEach(function(p){ if(!p) return; if(/^\s+$/.test(p)){f.appendChild(document.createTextNode(p));return;}
          var s=document.createElement('span'); s.className='cw'; s.textContent=p; f.appendChild(s); });
        n.parentNode.replaceChild(f,n);
      } else if(n.nodeType===1 && !/^(BR|IMG|SVG)$/i.test(n.tagName)) split(n);
    });
  }
  var io=new IntersectionObserver(function(ents){
    ents.forEach(function(en){ if(!en.isIntersecting) return; var el=en.target; io.unobserve(el);
      var ws=el.querySelectorAll('.cw'); for(var i=0;i<ws.length;i++) ws[i].style.transitionDelay=(Math.min(i,12)*0.035)+'s';
      requestAnimationFrame(function(){el.classList.add('calm-in');}); });
  },{rootMargin:'0px 0px -6% 0px',threshold:.1});
  heads.forEach(function(el){
    if(/^H[12]$/.test(el.tagName)||el.classList.contains('h3x')||el.tagName==='H3'||el.classList.contains('pk-sub')){split(el);el.classList.add('calm-words');}
    else el.classList.add('calm-fade');
    io.observe(el);
  });
})();

/* Helle Abschnitte: das Nebelgrau fährt beim Erreichen von links über den dunkelblauen Grund */
(function(){
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce||!('IntersectionObserver' in window)) return;
  var secs=[].slice.call(document.querySelectorAll('main .sec.light'));
  var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('ia-lit'); io.unobserve(e.target);} }); },{rootMargin:'0px 0px -25% 0px'});
  secs.forEach(function(s){ var r=s.getBoundingClientRect(); if(r.top<innerHeight*.75) return; s.classList.add('ia-wipe'); io.observe(s); });
})();


/* „Überspringen“: ruhiges, gleichmäßiges Gleiten zum Inhalt statt hartem Sprung */
(function(){
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  [].forEach.call(document.querySelectorAll('.st-skip'),function(a){
    a.addEventListener('click',function(e){
      var t=document.querySelector(a.getAttribute('href')); if(!t||reduce) return;
      e.preventDefault();
      var y0=window.scrollY, y1=t.getBoundingClientRect().top+y0, d=y1-y0;
      var dur=Math.min(1400,Math.max(700,Math.abs(d)*.35)), t0=null;
      var html=document.documentElement, prev=html.style.scrollBehavior; html.style.scrollBehavior='auto';
      function ease(x){return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2}
      function step(ts){ if(t0===null) t0=ts; var k=Math.min(1,(ts-t0)/dur);
        window.scrollTo(0,y0+d*ease(k));
        if(k<1) requestAnimationFrame(step); else { html.style.scrollBehavior=prev; if(history.replaceState) history.replaceState(null,'',a.getAttribute('href')); } }
      requestAnimationFrame(step);
    });
  });
})();
