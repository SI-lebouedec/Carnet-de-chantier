/* Historique des résultats de l'élève (29/12/2026, demande de Robin) : au-dessus de chaque série de questions, le dernier
   score avec sa date, puis tous les essais avec leurs cibles ; un clic sur une cible ratée montre la question et sa correction.
   Les résultats viennent du Google Sheet (onglet « Quiz – Résultats »), par le script du carnet : action « historique »,
   avec le jeton de l'élève connecté, donc seulement ses propres lignes. Copie gardée dans le navigateur (clé ac-histo),
   effacée à la déconnexion. Chargé par charte.js ; styles dans suivi.css. Rien ne s'affiche sans connexion. */
(function(){
'use strict';
var SK='ac-carnet-session',CK='ac-histo',FRAIS=5*60000;
var EP=(window.SITE&&window.SITE.acEndpoint)||'';
if(!EP||window.AChisto)return;
var file=(location.pathname.split('/').pop()||'index.html').replace(/\.html$/,'')||'index';
var PANNE={reseau:'Ils ne s\'affichent pas : vérifie ta connexion internet.',session:'Ta connexion a expiré : quitte puis reconnecte-toi.',serveur:'Ils ne s\'affichent pas pour le moment. Réessaie plus tard.'};
var PERDU={reseau:'n\'a peut-être pas été enregistré : vérifie ta connexion internet.',session:'n\'a pas été enregistré : quitte puis reconnecte-toi.',serveur:'n\'a pas pu être enregistré. Préviens ton professeur si cela se reproduit.'};
function type(err){return err==='reseau'?'reseau':/^invalid (session|credentials)$/.test(err)?'session':'serveur'}
var cause='reseau',tour=0;
var rows=null,etat='charge',blocs=[],uid=0;

function ses(){try{var s=JSON.parse(localStorage.getItem(SK)||'null');return s&&s.jeton&&s.nom?s:null}catch(e){return null}}
function id(s){return s.code+'|'+s.prenom+'|'+s.nom}
function lireCopie(s){try{var c=JSON.parse(localStorage.getItem(CK)||'null');return c&&c.id===id(s)&&Array.isArray(c.r)?c:null}catch(e){return null}}
function garder(s,t){try{localStorage.setItem(CK,JSON.stringify({id:id(s),t:t,r:rows}))}catch(e){}}
function oublier(){rows=null;try{localStorage.removeItem(CK)}catch(e){}}
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function txt(h){var d=document.createElement('div');d.innerHTML=h||'';return (d.textContent||'').replace(/\s+/g,' ').trim()}
/* même transformation que track.js, pour retrouver la question d'origine */
function env(t){return String(t).replace(/\s*\|\s*/g,' / ').trim()}

var MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
function date(ms,h){var d=new Date(ms),j=d.getDate();
 return (j===1?'1er':j)+' '+MOIS[d.getMonth()]+(d.getFullYear()!==new Date().getFullYear()?' '+d.getFullYear():'')+(h?' à '+d.getHours()+' h '+('0'+d.getMinutes()).slice(-2):'')}

/* ---------- corrections : la question d'origine est relue dans les données de la page ---------- */
function correction(b,e,pos){
 var rat=e.rat?e.rat.split(' | ').map(function(x){return x.trim()}):[],rang=0,i;
 for(i=0;i<pos;i++)if(e.cib.charAt(i)==='○')rang++;
 var brut=rat[rang]||'';
 if(b.type==='qcm'){
  var Q=(window.QZ||{})[b.cle];
  for(i=0;i<rat.length;i++)if(rat[i].indexOf('Q'+(pos+1)+' · ')===0)brut=rat[i];
  var q=Q&&Q[pos],dit=brut.replace(/^Q\d+ · /,'');
  /* la question a pu changer depuis : on ne montre la correction que si l'énoncé est le même */
  if(q&&dit&&env(txt(q.q).slice(0,100))===dit)return '<p class="hq">'+q.q+'</p><p><b>Bonne réponse :</b> '+q.o[q.c]+'</p><p>'+q.e+'</p>';
  brut=dit;
 }else if(b.type==='vf'){
  var V=(window.VF||{})[b.seq]||[];
  for(i=0;i<V.length;i++)if(env('« '+V[i][0].slice(0,110)+' »')===brut)return '<p class="hq">« '+V[i][0]+' »</p><p><b>'+(V[i][1]?'Vrai.':'Faux.')+'</b> '+V[i][2]+'</p>';
 }else if(b.type==='fj'&&window.FJaide){
  var h=window.FJaide(b.seq,brut,env);if(h)return h;
 }
 if(!brut)return '';
 return '<p class="hq">'+esc(brut)+'</p><p>Cette question a changé depuis : refais la série pour voir la nouvelle.</p>';
}

/* ---------- affichage ---------- */
function essais(b){return (rows||[]).filter(function(r){return r.cle===b.cle})}
function note(e){return '<b class="hsc">'+e.sc+' / '+e.tot+'</b>'}
function rendre(b){
 var h=b.h;
 if(!rows){h.innerHTML='<p class="hs"><span class="hl">Mes résultats</span> '+(etat==='panne'?''+PANNE[cause]+'':'Je les cherche…')+'</p>';return}
 var E=essais(b);
 if(!E.length){h.innerHTML='<p class="hs"><span class="hl">Mes résultats</span> Pas encore fait.</p>'+b.msg;return}
 var d=E[0],m=E.reduce(function(a,x){return x.sc/x.tot>a.sc/a.tot?x:a},d),zid='hz'+b.n;
 h.innerHTML='<p class="hs"><span class="hl">Mes résultats</span> <span>Dernier : '+note(d)+' le '+date(d.d)+'</span>'+
  (b.type!=='vf'&&E.length>1&&m!==d?'<span>Meilleur : '+note(m)+' le '+date(m.d)+'</span>':'')+
  '<button class="btn" type="button" aria-expanded="'+b.ouvert+'" aria-controls="'+zid+'">'+(b.ouvert?'Replier':E.length>1?'Voir mes '+E.length+' essais':'Voir le détail')+'</button></p>'+b.msg+
  '<div class="hz" id="'+zid+'"'+(b.ouvert?'':' hidden')+'></div>';
 h.querySelector('.hs .btn').onclick=function(){b.ouvert=!b.ouvert;rendre(b);h.querySelector('.hs .btn').focus({preventScroll:true})};
 if(!b.ouvert)return;
 var z=h.querySelector('.hz'),rates=0;
 var ol=document.createElement('ol');z.appendChild(ol);
 E.slice(0,b.tout?E.length:5).forEach(function(e){
  var li=document.createElement('li');
  li.innerHTML='<div class="hli"><span class="hd">'+date(e.d,true)+'</span>'+note(e)+'<span class="biath"></span></div><div class="hc" aria-live="polite"></div>';
  var bi=li.querySelector('.biath'),hc=li.querySelector('.hc');
  e.cib.split('').forEach(function(c,k){
   var ko=c==='○',cor=ko?correction(b,e,k):'',t=document.createElement(cor?'button':'span');
   t.className='tg '+(ko?'miss':'hit');
   if(cor){rates++;t.type='button';t.setAttribute('aria-expanded','false');t.setAttribute('aria-label','Question '+(k+1)+' ratée : voir la correction');
    t.onclick=function(){var etait=t.getAttribute('aria-expanded')==='true';
     bi.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-expanded','false')});
     hc.innerHTML=etait?'':'<div class="hcor">'+cor+'</div>';t.setAttribute('aria-expanded',String(!etait))}}
   else{t.setAttribute('role','img');t.setAttribute('aria-label','Question '+(k+1)+(ko?' ratée':' juste'))}
   bi.appendChild(t)});
  ol.appendChild(li)});
 if(rates)ol.insertAdjacentHTML('beforebegin','<p class="hn">Touche une croix rouge pour revoir la question et sa correction.</p>');
 if(!b.tout&&E.length>5){var p=document.createElement('button');p.type='button';p.className='btn';p.textContent=E.length===6?'Voir l\'essai plus ancien':'Voir les '+(E.length-5)+' essais plus anciens';p.onclick=function(){b.tout=true;rendre(b);h.querySelector('.hs .btn').focus({preventScroll:true})};z.appendChild(p)}
}
function tous(){blocs.forEach(rendre)}

/* ---------- repérage des séries de la page ---------- */
function poser(el,o){
 if(el._histo||blocs.some(function(b){return b.cle===o.cle}))return;
 el._histo=1;el.classList.add('a-histo');o.n=++uid;o.ouvert=false;o.msg='';
 o.h=document.createElement('div');o.h.className='histo';
 /* section repliée (vrai ou faux) : l'historique reste visible au-dessus de la partie qui se replie */
 var ou=el.closest('.fold-body')||el;ou.parentNode.insertBefore(o.h,ou);blocs.push(o);rendre(o);
}
function reperer(){
 document.querySelectorAll('.qz[data-quiz]').forEach(function(el){poser(el,{type:'qcm',cle:el.dataset.quiz})});
 var v=document.getElementById('vf');if(v&&v.dataset.seq)poser(v,{type:'vf',cle:'vf-'+v.dataset.seq,seq:v.dataset.seq});
 document.querySelectorAll('.fjeu[data-fj]').forEach(function(el){poser(el,{type:'fj',cle:'fj-'+el.dataset.fj,seq:el.dataset.fj})});
 /* autres séries à cibles : score et cibles seulement (l'énoncé des questions ratées n'est pas enregistré) */
 var S=[].filter.call(document.querySelectorAll('.biath'),function(el){return el._cle&&!el.closest('.histo')}),K=S.map(function(el){return el._cle()});
 /* deux séries de même nom dans la page : leurs résultats sont confondus dans le Sheet, on n'affiche rien */
 S.forEach(function(el,i){if(K.indexOf(K[i])===K.lastIndexOf(K[i]))poser(el,{type:'serie',cle:K[i]})});
}
function retirer(){blocs.forEach(function(b){b.h.remove()});document.querySelectorAll('.qz,#vf,.biath').forEach(function(el){el._histo=0;el.classList.remove('a-histo')});blocs=[]}

/* ---------- lecture du Sheet ---------- */
function charger(encore){
 var s=ses(),moi=++tour;if(!s)return;
 fetch(EP,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'historique',jeton:s.jeton})}).then(function(r){return r.json()}).then(function(j){
  var n=ses();if(moi!==tour||!n||id(n)!==id(s))return;   /* déconnexion pendant l'attente */
  if(!j||!j.ok){if(j&&j.error==='unknown action'){oublier();retirer();return}  /* script pas encore à jour : rien à montrer */
   echec(j&&j.error);return}
  var recents=(rows||[]).filter(function(r){return r.neuf>Date.now()-60000&&!j.essais.some(function(x){return x.cle===r.cle&&Math.abs(x.d-r.d)<60000})});
  rows=recents.concat(j.essais);garder(s,Date.now());tous();
 }).catch(function(){if(moi===tour)echec('reseau')});
 function echec(err){
  cause=type(err);
  /* toute la classe en même temps : un seul nouvel essai, à un moment tiré au hasard */
  if(encore!==false&&cause!=='session'&&err!=='too many'){setTimeout(function(){if(moi===tour)charger(false)},3000+Math.random()*4000);return}
  etat='panne';tous();
 }
}
function demarrer(){
 var s=ses();if(!s)return;
 var c=lireCopie(s);rows=c?c.r:null;etat='charge';reperer();
 if(!blocs.length)return;
 if(!c)charger();else if(Date.now()-c.t>FRAIS)setTimeout(charger,Math.random()*2000);
}

/* série terminée : track.js prévient quand le script a répondu */
document.addEventListener('ac-resultat',function(ev){
 var x=ev.detail||{},s=ses();if(!s)return;
 reperer();
 var b=blocs.filter(function(k){return k.cle===x.cle})[0];
 if(!x.ok){if(b){b.msg='<p class="hko" role="status">Ce résultat ('+(+x.score)+' / '+(+x.total)+') '+PERDU[type(x.error)]+'</p>';rendre(b)}return}
 if(!rows){charger();return}                   /* pas encore de liste : on la demande, ce résultat est dedans */
 rows.unshift({d:Date.now(),cle:x.cle,sc:+x.score,tot:+x.total,cib:x.cibles||'',rat:x.ratees||'',neuf:Date.now()});
 var c=lireCopie(s);garder(s,c?c.t:0);
 if(b){b.msg='';rendre(b)}
});
if(window.AC&&AC.onChange)AC.onChange(function(s){retirer();oublier();if(s)demarrer()});
window.AChisto={recharger:charger};
demarrer();
})();
