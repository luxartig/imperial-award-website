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

  // Seiten-Animationen entfernt (Runde 33): Inhalte stehen sofort da.
})();
