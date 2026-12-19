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
