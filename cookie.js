/* Cookie-Auswahl (keine externen Dienste). Optionale Technologien sind derzeit keine eingebunden;
   die Auswahl wird gespeichert und steht als window.IA_consent bereit. */
(function(){
  var KEY='ia-consent-v1', en=(document.documentElement.lang||'de').indexOf('en')===0;
  var T=en?{txt:'We use essential technologies to operate our website. With your consent, we use additional technologies for analytics and advertising. You can change your preferences at any time.',all:'Accept all',ess:'Essential only',set:'Settings',priv:'Privacy',pol:'Cookie policy',ph:'Cookie settings',nec:'Essential',necd:'Required for operation and security. Always active.',an:'Analytics',and:'Helps us understand how the website is used.',mk:'Marketing',mkd:'Used for advertising.',save:'Save selection',privH:'en-datenschutz.html',polH:'en-cookies.html'}
         :{txt:'Wir verwenden notwendige Technologien für den Betrieb unserer Website. Mit Ihrer Zustimmung verwenden wir zusätzliche Technologien zur Analyse und Werbung. Ihre Auswahl können Sie jederzeit ändern.',all:'Alle akzeptieren',ess:'Nur notwendige',set:'Einstellungen',priv:'Datenschutz',pol:'Cookie-Richtlinie',ph:'Cookie-Einstellungen',nec:'Notwendig',necd:'Für Betrieb und Sicherheit erforderlich. Immer aktiv.',an:'Analyse',and:'Hilft uns zu verstehen, wie die Website genutzt wird.',mk:'Marketing',mkd:'Wird für Werbung verwendet.',save:'Auswahl speichern',privH:'datenschutz.html',polH:'cookies.html'};
  function get(){try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}}
  function put(a,m){var c={analyse:!!a,marketing:!!m,t:Date.now()};try{localStorage.setItem(KEY,JSON.stringify(c))}catch(e){}window.IA_consent=c;close();}
  window.IA_consent=get();
  var box;
  function close(){if(box){box.remove();box=null;}}
  function open(settings){
    close(); var c=window.IA_consent||{};
    box=document.createElement('div'); box.className='cc'; box.setAttribute('role','dialog'); box.setAttribute('aria-label',T.ph);
    box.innerHTML='<div class="cc-in"><p class="cc-txt">'+T.txt+'</p>'+
      (settings?'<div class="cc-set"><label class="cc-row"><input type="checkbox" checked disabled><span><b>'+T.nec+'</b><small>'+T.necd+'</small></span></label><label class="cc-row"><input type="checkbox" id="ccA"'+(c.analyse?' checked':'')+'><span><b>'+T.an+'</b><small>'+T.and+'</small></span></label><label class="cc-row"><input type="checkbox" id="ccM"'+(c.marketing?' checked':'')+'><span><b>'+T.mk+'</b><small>'+T.mkd+'</small></span></label></div>':'')+
      '<div class="cc-btns"><button type="button" class="cc-b" data-a="all">'+T.all+'</button><button type="button" class="cc-b" data-a="ess">'+T.ess+'</button><button type="button" class="cc-b" data-a="'+(settings?'save':'set')+'">'+(settings?T.save:T.set)+'</button></div>'+
      '<p class="cc-links"><a href="'+T.privH+'">'+T.priv+'</a><a href="'+T.polH+'">'+T.pol+'</a></p></div>';
    document.body.appendChild(box);
    box.addEventListener('click',function(e){var a=e.target.getAttribute&&e.target.getAttribute('data-a'); if(!a) return;
      if(a==='all') put(1,1); else if(a==='ess') put(0,0); else if(a==='set') open(true);
      else put(box.querySelector('#ccA').checked,box.querySelector('#ccM').checked);});
    var f=box.querySelector('.cc-b'); if(f&&settings) f.focus();
  }
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.cc-open'); if(b){e.preventDefault();open(true);}});
  if(!window.IA_consent) open(false);
})();
