/* Mise en page compacte : chaque figure garde la taille pour laquelle elle a été dessinée (au lieu d'être agrandie à toute la largeur),
   et se place à côté du texte quand il y a la place. Aucun contenu n'est modifié : on déplace seulement des blocs. */
(function(){
 function vbw(svg){var v=(svg.getAttribute('viewBox')||svg.getAttribute('viewbox')||'').trim().split(/\s+/).map(Number);return v.length===4&&v[2]>0?v[2]:0}
 function skipFig(f){return f.closest('.calc,.steps,.qz,details,.legb,.ph2,.ph3,.phgrid,.modes,.os')||/photo|figp|nat|os-fig|mode|phc/.test(f.className)}
 function isText(e){return e&&/^(P|UL|OL)$/.test(e.tagName)&&!e.classList.contains('note')&&!e.classList.contains('exo-q')}

 function run(){
  /* 0. glossaire : chaque schéma garde sa taille et se place à côté du texte */
  [].forEach.call(document.querySelectorAll('.entry>figure'),function(f){
   var svg=f.querySelector('svg');if(!svg)return;
   var w=vbw(svg)||+((svg.getAttribute('viewbox')||'').split(/\s+/)[2])||0;if(!w)return;
   f.style.setProperty('--fw',Math.min(Math.round(w*1.2)+16,500)+'px');f.classList.add('gfig');
   if(w>=600){f.classList.add('gwide');var see=f.parentElement.querySelector(':scope>p.see');if(see)see.insertAdjacentElement('beforebegin',f);return}
   var h3=f.parentElement.querySelector(':scope>h3');if(h3&&h3.nextElementSibling!==f)h3.insertAdjacentElement('afterend',f);
  });
  /* 0 bis. figures à largeur écrite dans la page : même agrandissement que les autres (29/12/2026) */
  if(innerWidth>700)[].forEach.call(document.querySelectorAll('main figure.fig[style*="--fw"]'),function(f){
   var w=parseFloat(f.style.getPropertyValue('--fw'));if(w)f.style.setProperty('--fw',Math.min(Math.round(w*1.35),940)+'px');
  });
  /* 1. calculateurs : largeur de la colonne figure = largeur naturelle du dessin */
  [].forEach.call(document.querySelectorAll('.calc .dcg-fig svg'),function(s){
   var w=vbw(s);if(w){var d=s.closest('.dcg');if(d)d.style.setProperty('--dw',Math.min(Math.round(w*1.5),700)+'px')}
  });
  /* 2. figures du cours : taille naturelle, puis à côté du texte */
  [].forEach.call(document.querySelectorAll('main figure.fig'),function(fig){
   if(skipFig(fig))return;
   var svg=fig.querySelector(':scope>svg');if(!svg)return;
   var w=vbw(svg);if(!w)return;
   var fw=Math.round(w*1.12)+22;                 /* + marges intérieures de la figure */
   /* 29/12/2026 : largeur affichée plus grande que la taille naturelle, pour des textes d'au moins 12 px */
   fig.style.setProperty('--fw',Math.min(Math.round(w*(fw>560?1.4:1.3))+22,fw>560?940:560)+'px');
   var par=fig.parentElement;
   if(!par||!par.classList.contains('sec')||fw>560)return;   /* à côté du texte seulement si la figure est assez étroite */
   var group=[],n=fig.nextElementSibling;
   while(n&&isText(n)&&group.length<2){group.push(n);n=n.nextElementSibling}
   var pre=null;
   if(!group.length){var p=fig.previousElementSibling;if(isText(p)){pre=p}}
   if(!group.length&&!pre)return;
   var wrap=document.createElement('div');wrap.className='fl';
   if(pre){par.insertBefore(wrap,pre);wrap.appendChild(fig);wrap.appendChild(pre)}
   else{par.insertBefore(wrap,fig);wrap.appendChild(fig);group.forEach(function(g){wrap.appendChild(g)})}
   fig.classList.add('figf');
  });
 }
 /* 4. téléphone : chaque texte trop petit grandit jusqu'à 9,5 px à l'écran, tant qu'il ne touche ni un autre texte, ni le bord du schéma, ni celui de sa case */
 var CIBLE=9.5;
 function grandir(svg){
  var R=svg.getBoundingClientRect(),v=svg.viewBox&&svg.viewBox.baseVal;if(R.width<120||!v||!v.width)return;
  var T=[].filter.call(svg.querySelectorAll('text'),function(t){return t.textContent.trim()&&!t.closest('defs')});
  T.forEach(function(t){if(t.__g){[t].concat([].slice.call(t.querySelectorAll('tspan'))).forEach(function(e){if(e.__o!==undefined){e.style.fontSize=e.__o;delete e.__o}});t.__g=0}});
  var I=T.map(function(t){var m=t.getScreenCTM(),k=Math.hypot(m.b,m.d),c=getComputedStyle(t);return{t:t,k:k,f:parseFloat(c.fontSize),r:t.getBoundingClientRect(),on:c.visibility!=='hidden'&&+c.opacity>0&&!t.closest('.et-seul')}}).filter(function(i){return i.r.width>0&&i.on});
  if(!I.some(function(i){return i.f*i.k<CIBLE-.2}))return;
  var B=[].map.call(svg.querySelectorAll('rect'),function(e){return e.getBoundingClientRect()}).filter(function(r){return r.width>8&&r.width<R.width*.9});
  function dans(a,b,g){return a.left>=b.left-g&&a.right<=b.right+g&&a.top>=b.top-g&&a.bottom<=b.bottom+g}
  function touche(a,b){var h=(a.bottom-a.top)*.14,q=(b.bottom-b.top)*.14;return a.left<b.right+1.5&&b.left<a.right+1.5&&a.top+h<b.bottom-q&&b.top+q<a.bottom-h}
  I.forEach(function(i){i.b=B.filter(function(b){return dans(i.r,b,0)})[0];i.pt=B.filter(function(b){return b!==i.b&&b.width<45&&b.height<30&&!touche(i.r,b)});i.deja=I.filter(function(j){return j!==i&&touche(i.r,j.r)})});
  I.filter(function(i){return i.f*i.k<CIBLE-.2}).sort(function(a,b){return a.f*a.k-b.f*b.k}).forEach(function(i){
   var P=[].filter.call(i.t.querySelectorAll('tspan'),function(e){return e.getAttribute('font-size')||e.style.fontSize}).map(function(e){return{e:e,f:parseFloat(getComputedStyle(e).fontSize)}});
   function mets(x){[{e:i.t,f:i.f}].concat(P).forEach(function(q){if(q.e.__o===undefined)q.e.__o=q.e.style.fontSize;q.e.style.setProperty('font-size',(q.f*x).toFixed(2)+'px','important')});i.t.__g=1}
   var max=CIBLE/(i.f*i.k),x,ok=false;
   for(x=max;x>1.02;x-=(max-1)/7){mets(x);var r=i.t.getBoundingClientRect();
    if(r.left<R.left||r.right>R.right||r.top<R.top||r.bottom>R.bottom)continue;
    if(i.b&&!dans(r,i.b,0))continue;
    if(i.pt.some(function(b){return touche(r,b)}))continue;
    if(I.some(function(j){return j!==i&&i.deja.indexOf(j)<0&&touche(r,j.r)}))continue;
    i.r=r;ok=true;break}
   if(!ok)mets(1);
  });
 }
 function textes(){
  if(innerWidth>520||!window.MutationObserver)return;
  [].forEach.call(document.querySelectorAll('main svg[role=img],main figure svg,main .dcg-fig svg'),function(s){
   if(s.__gr||s.closest('button,.zoomov')||!s.querySelector('text'))return;s.__gr=1;
   var att=0;function plus(){if(att)return;att=requestAnimationFrame(function(){att=0;grandir(s)})}
   new MutationObserver(plus).observe(s,{childList:true,subtree:true,attributes:true,attributeFilter:['viewBox']});
   if(window.ResizeObserver)new ResizeObserver(plus).observe(s);plus();
  });
 }
 /* 3. téléphone : le schéma reste visible pendant qu'on bouge les curseurs, s'il laisse assez de place dessous */
 function colle(){
  var tel=innerWidth<=700,top=document.querySelector('.thin'),y=top&&top.offsetHeight?61+top.offsetHeight:61;
  [].forEach.call(document.querySelectorAll('.calc .dcg'),function(d){
   var f=d.querySelector(':scope>.dcg-fig'),c=d.querySelector(':scope>.ctl');if(!f||!c)return;
   var s=[].filter.call(f.querySelectorAll('svg'),function(v){return v.getBoundingClientRect().height>0&&!v.closest('button')});
   var h=s.length?s[s.length-1].getBoundingClientRect().bottom-f.getBoundingClientRect().top:0;
   var ok=tel&&h>0&&c.querySelector('input[type=range]')&&!f.querySelector('svg.et-in')&&h<(innerHeight-y)*.52;
   f.classList.toggle('colle',!!ok);if(ok)f.style.setProperty('--ct',y+'px');
  });
 }
 addEventListener('resize',colle);
 var css=document.createElement('link');css.rel='stylesheet';css.href='assets/compact.css';document.head.appendChild(css);
 if(document.readyState==='complete')setTimeout(tout,60);else addEventListener('load',function(){setTimeout(tout,60)});
 function tout(){run();setTimeout(function(){colle();textes()},300)}
 addEventListener('resize',textes);
})();
