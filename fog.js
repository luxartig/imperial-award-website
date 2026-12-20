/* Imperial Award · realistischer Nebel über die ganze Seite.
   Weiche, langsam ziehende Nebelschwaden (eigene Rauschtextur, keine Bibliothek).
   Beim Übergang von Dunkel zu Hell (erster heller Abschnitt) wird der Nebel dichter,
   der Wechsel geschieht also „durch den Nebel“. Danach bleibt ein leichter Schleier. */
(function(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var c=document.createElement('canvas'); c.id='iaFog'; c.setAttribute('aria-hidden','true');
  document.body.appendChild(c);
  var g=c.getContext('2d');
  // Kachelbare Rauschtextur (fraktales Value-Noise)
  function tex(w,h,seed){
    var t=document.createElement('canvas'); t.width=w; t.height=h;
    var x=t.getContext('2d'), d=x.createImageData(w,h), a=new Float32Array(w*h);
    var r=seed; function rnd(){ r=(r*16807)%2147483647; return r/2147483647; }
    for(var o=0,amp=1,cell=128;o<4;o++,amp*=.5,cell/=2){
      var gw=Math.ceil(w/cell), gh=Math.ceil(h/cell), grid=[];
      for(var i=0;i<gw*gh;i++) grid.push(rnd());
      for(var y=0;y<h;y++) for(var X=0;X<w;X++){
        var gx=X/cell, gy=y/cell, x0=Math.floor(gx), y0=Math.floor(gy), fx=gx-x0, fy=gy-y0;
        fx=fx*fx*(3-2*fx); fy=fy*fy*(3-2*fy);
        var x1=(x0+1)%gw, y1=(y0+1)%gh, v00=grid[y0*gw+x0], v10=grid[y0*gw+x1], v01=grid[y1*gw+x0], v11=grid[y1*gw+x1];
        a[y*w+X]+=amp*((v00*(1-fx)+v10*fx)*(1-fy)+(v01*(1-fx)+v11*fx)*fy);
      }
    }
    for(var k=0;k<w*h;k++){ var v=Math.max(0,(a[k]/1.88-.36)/.5); v=v*v*(3-2*v);
      d.data[k*4]=244; d.data[k*4+1]=246; d.data[k*4+2]=250; d.data[k*4+3]=Math.round(v*255); }
    x.putImageData(d,0,0); return t;
  }
  var T1=tex(512,256,7), T2=tex(512,256,31);
  var W=0,H=0,dpr=1;
  function resize(){ dpr=1; W=innerWidth; H=innerHeight; c.width=Math.round(W*.5*dpr); c.height=Math.round(H*.5*dpr); }
  resize(); addEventListener('resize',resize);
  // Erster heller Abschnitt nach dunklem Bereich = Übergang
  var edge=document.querySelector('main .light');
  function level(){
    // Dunkle Seiten oben ohne Nebel; beim Übergang zum ersten hellen Abschnitt zieht dichter
    // Nebel auf, dahinter wird es hell. Danach bleibt ein leichter Schleier auf Hell.
    var base=0, boost=0;
    if(edge){ var top=edge.getBoundingClientRect().top;
      if(top<H*.6) base=.12;                     // nur über hellen Bereichen
      var z=(top-H*.5)/(H*.45); boost=Math.exp(-z*z)*.95*Math.min(1,Math.max(0,(H-top)/(H*.3))); }
    return Math.min(1,base+boost);
  }
  function layer(T,t,speed,scale,yOff,alpha){
    var cw=c.width, ch=c.height, tw=cw*scale, th=tw*T.height/T.width;
    var ox=-(((t*speed)%tw)+tw)%tw, y=ch*yOff;
    g.globalAlpha=alpha;
    for(var yy=y-th; yy<ch; yy+=th) for(var xx=ox; xx<cw; xx+=tw) g.drawImage(T,xx,yy,tw,th);
  }
  var shown=0;
  function frame(now){
    requestAnimationFrame(frame);
    var t=now/1000, L=level(); shown+=(L-shown)*.08;
    c.style.opacity=shown.toFixed(3);
    if(shown<.01){ if(!c._clear){ g.clearRect(0,0,c.width,c.height); c._clear=1; } return; } c._clear=0;
    g.clearRect(0,0,c.width,c.height);
    var sy=scrollY*.04;
    layer(T1,t,c.width*.01,2.6,0,1);
    layer(T2,t,-c.width*.016,1.9,.35,.6);
    // unten etwas dichter, oben lichter
    g.globalCompositeOperation='destination-in';
    var gr=g.createLinearGradient(0,0,0,c.height); gr.addColorStop(0,'rgba(0,0,0,.45)'); gr.addColorStop(.55,'rgba(0,0,0,.85)'); gr.addColorStop(1,'rgba(0,0,0,1)');
    g.globalAlpha=1; g.fillStyle=gr; g.fillRect(0,0,c.width,c.height);
    g.globalCompositeOperation='source-over';
  }
  requestAnimationFrame(frame);
})();
