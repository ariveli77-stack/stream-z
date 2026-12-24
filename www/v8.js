/* Stream'z v8 : artistes et discographie, MediaSession, pont natif Android, mini-lecteur PC, rafraîchissement adaptatif */
(()=>{'use strict';
const DZ='https://api.deezer.com';
const dz=async p=>{const u=DZ+p;try{return await G(u)}catch(e){return await jsonp(u)}};
const MEM=new Map();
const cacheDz=async(k,ttl,f)=>{const m=MEM.get(k);if(m&&Date.now()-m.t<ttl)return m.v;const v=await f();MEM.set(k,{t:Date.now(),v});if(MEM.size>200)MEM.delete(MEM.keys().next().value);return v};
const H=36e5;

/* ================= Artistes ================= */
const art=a=>({id:a.id,name:a.name,img:a.picture_xl||a.picture_big||a.picture_medium||'',fans:a.nb_fan||0});
async function findArtists(q,n=4){const j=await cacheDz('sa:'+nrm(q),6*H,()=>dz('/search/artist?q='+E(q)+'&limit='+n));return(j.data||[]).map(art)}
async function artistInfo(id){return cacheDz('ai:'+id,12*H,async()=>{
 const [a,top,alb,rel]=await Promise.allSettled([dz('/artist/'+id),dz('/artist/'+id+'/top?limit=20'),dz('/artist/'+id+'/albums?limit=100'),dz('/artist/'+id+'/related?limit=10')]);
 if(a.status!=='fulfilled'||a.value.error)throw new Error('Artiste introuvable');
 const seen=new Set(),albums=((alb.value&&alb.value.data)||[]).filter(x=>{const k=nrm(x.title)+x.record_type;if(seen.has(k))return false;seen.add(k);return true})
  .map(x=>({id:x.id,title:x.title,cover:x.cover_xl||x.cover_big||x.cover_medium||'',date:x.release_date||'',type:x.record_type||'album'})).sort((p,q)=>q.date.localeCompare(p.date));
 return{artist:art(a.value),top:((top.value&&top.value.data)||[]).map(t=>({title:t.title_short||t.title,by:t.artist&&t.artist.name||'',img:t.album&&(t.album.cover_xl||t.album.cover_big)||'',dur:t.duration||0})),
  albums,related:((rel.value&&rel.value.data)||[]).map(art)}})}
/* un titre Deezer devient un titre YouTube jouable (une recherche par titre, gardée 7 jours) */
async function resolve(d){const k=nrm(d.by+' '+d.title),C=DB.rsc||(DB.rsc={}),c=C[k];let t=c&&Date.now()-c.t<7*24*H?c.v:null;
 if(!t){const l=await ytSearch(d.by+' '+d.title,{max:6});const best=l.find(x=>near(x.title,d.title))||l[0];if(!best)return null;t=slim(best);C[k]={t:Date.now(),v:t};
  const ks=Object.keys(C);if(ks.length>300){ks.sort((a,b)=>C[a].t-C[b].t).slice(0,60).forEach(x=>delete C[x])}saveSoon()}
 return Object.assign({},t,{cov:d.img||t.cov,title:d.title||t.title,by:d.by||t.by})}
let pend=null;
async function playDz(list,i){if(!KEY()){toast('La clé YouTube est nécessaire pour lire ce titre');return}
 toast('Chargement…',2500);const first=await resolve(list[i]).catch(()=>null);
 if(!first){toast('Titre introuvable sur YouTube');return}
 await playList([first],0,{mode:'audio'});pend={q:Q,rest:list.slice(i+1).concat(list.slice(0,i)),busy:false}}
/* les titres suivants sont résolus au fil de l'eau, un par un, pour ménager le quota YouTube */
setInterval(async()=>{const p=pend;if(!p||p.busy||p.q!==Q||!p.rest.length||Q.list.length-Q.i>2)return;p.busy=true;
 try{const d=p.rest.shift(),t=await resolve(d);if(p.q===Q&&t&&!Q.list.some(x=>key(x)===key(t)))Q.list.push(t)}catch(e){}p.busy=false},2500);
async function playArtist(a,shuffle){if(!KEY()){toast('La clé YouTube est nécessaire');return}toast('Chargement…',2500);
 const l=(await cached('ar:'+a.id,6*H,()=>ytSearch(a.name,{max:30}))).filter(t=>near(t.by,a.name)||near(t.title,a.name));
 if(!l.length){toast('Aucun titre trouvé');return}const L=reg(l);if(shuffle){shuf=true;$('#shuf').classList.add('on')}playList(l,shuffle?Math.floor(Math.random()*l.length):0)}
const ft=n=>n?fmtN(n)+' fans':'';
const yr=d=>d?d.slice(0,4):'';
const TYPES={album:'Album',single:'Single',ep:'EP',compile:'Compilation'};
const alCard=a=>`<button class="card sq alb" data-go="album" data-id="${a.id}" data-tip="${esc(a.title)}"><span class="im"><img src="${esc(a.cover)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"></span><b>${esc(a.title)}</b><span class="s">${yr(a.date)} · ${TYPES[a.type]||'Album'}</span></button>`;
const arCard=a=>`<button class="card sq arc" data-go="artist" data-id="${a.id}" data-tip="${esc(a.name)}"><span class="im rd"><img src="${esc(a.img)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"></span><b>${esc(a.name)}</b><span class="s">${esc(ft(a.fans))}</span></button>`;
const dzRow=(d,i,L)=>`<button class="row dzr" data-act="dzplay" data-l="${L}" data-i="${i}"><span class="n">${i+1}</span><img class="rimg" src="${esc(d.img)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><div class="tx"><span class="t">${esc(d.title)}</span><span class="s">${esc(d.by)}</span></div><span class="du">${d.dur?fmt(d.dur):''}</span></button>`;
const DL={};const regDz=a=>{const id='z'+Math.random().toString(36).slice(2,8);DL[id]=a;return id};
ACTS.dzplay=(t,a)=>{const L=DL[a.dataset.l];if(L)playDz(L,+a.dataset.i)};
ACTS.arplay=(t,a)=>playArtist(AR,a.dataset.sh==='1');
let AR=null;
async function artistView(){
 const tok=RT,m=$('#main');m.innerHTML='<p class="msg">Chargement de l\'artiste…</p>';
 let d;try{d=await artistInfo(V.id)}catch(e){if(tok===RT)m.innerHTML=backBtn+errBox(e);return}if(tok!==RT)return;
 AR=d.artist;const L=regDz(d.top),groups=[['album','Albums'],['single','Singles'],['ep','EP'],['compile','Compilations']];
 const used=new Set();let h=`<div class="head artist">${backBtn}<span class="im rd big"><img src="${esc(AR.img)}" alt=""></span><div><span class="s">Artiste</span><h1>${esc(AR.name)}</h1><span class="s">${esc(ft(AR.fans))}${d.albums.length?' · '+d.albums.length+' sorties':''}</span>
  <div class="acts"><button class="go" data-act="arplay">Lecture</button><button class="sec" data-act="arplay" data-sh="1">Aléatoire</button></div></div></div>`;
 if(d.top.length)h+=`<h2>Titres populaires</h2><div class="list one">${d.top.slice(0,10).map((x,i)=>dzRow(x,i,L)).join('')}</div>`;
 groups.forEach(([k,n])=>{const l=d.albums.filter(a=>a.type===k);l.forEach(a=>used.add(a));if(l.length)h+=`<h2>${n}</h2><div class="strip">${l.map(alCard).join('')}</div>`});
 const other=d.albums.filter(a=>!used.has(a));if(other.length)h+=`<h2>Autres sorties</h2><div class="strip">${other.map(alCard).join('')}</div>`;
 if(d.related.length)h+=`<h2>Artistes similaires</h2><div class="strip">${d.related.map(arCard).join('')}</div>`;
 m.innerHTML=h}
async function albumView(){
 const tok=RT,m=$('#main');m.innerHTML='<p class="msg">Chargement de l\'album…</p>';
 let a;try{a=await cacheDz('al:'+V.id,12*H,()=>dz('/album/'+V.id))}catch(e){if(tok===RT)m.innerHTML=backBtn+errBox(e);return}if(tok!==RT)return;
 const by=a.artist&&a.artist.name||'',cov=a.cover_xl||a.cover_big||'',tr=((a.tracks&&a.tracks.data)||[]).map(t=>({title:t.title_short||t.title,by:t.artist&&t.artist.name||by,img:cov,dur:t.duration||0})),L=regDz(tr);
 const tot=tr.reduce((s,t)=>s+t.dur,0);
 m.innerHTML=`<div class="head artist">${backBtn}<span class="im big"><img src="${esc(cov)}" alt=""></span><div><span class="s">${TYPES[a.record_type]||'Album'} · ${yr(a.release_date)}</span><h1>${esc(a.title)}</h1><span class="s"><a href="#" data-go="artist" data-id="${a.artist&&a.artist.id}" style="color:var(--ac)">${esc(by)}</a> · ${tr.length} titres · ${Math.round(tot/60)} min</span>
  <div class="acts"><button class="go" data-act="dzplay" data-l="${L}" data-i="0">Lecture</button></div></div></div><div class="list one">${tr.map((x,i)=>dzRow(x,i,L)).join('')}</div>`}
Object.assign(VIEWS,{artist:artistView,album:albumView});

/* ---- artistes dans la recherche ---- */
const _rs=runSearch;
runSearch=async function(){await _rs.apply(this,arguments);const q=(V.q||'').trim(),tok=RT;if(!q||V.name!=='search'||!['all','tracks'].includes(V.cat))return;
 try{const A=await findArtists(q,5);if(tok!==RT||!A.length)return;const el=$('#res');if(!el)return;
  const top=A.filter(a=>a.fans>2000||nrm(a.name)===nrm(q)).slice(0,4);if(!top.length)return;
  el.insertAdjacentHTML('afterbegin',`<section><h2>Artistes</h2><div class="strip arts">${top.map(arCard).join('')}</div></section>`)}catch(e){}};

/* ---- discographie de l'artiste en cours, dans « En lecture » ---- */
let dTok=0,dKey='';
function artistOfCur(t){return(typeof artistOf==='function'?artistOf(t):t.by)||t.by||''}
async function discFor(t){const body=$('#nvbody');if(!body||!t||t.live||t.ep||t.feed)return;const name=artistOfCur(t);if(!name||name==='Stream\'z')return;
 const k=nrm(name);if(k===dKey&&$('#nvdisc'))return;dKey=k;const tok=++dTok;
 let box=$('#nvdisc');if(!box){box=document.createElement('section');box.id='nvdisc';body.appendChild(box)}box.innerHTML='';
 try{const A=await findArtists(name,3);if(tok!==dTok)return;const a=A.find(x=>nrm(x.name)===k)||A[0];if(!a||!near(a.name,name)){box.innerHTML='';return}
  const d=await artistInfo(a.id);if(tok!==dTok)return;if(!d.albums.length){box.innerHTML='';return}
  box.innerHTML=`<h3>Discographie · ${esc(a.name)}</h3><div class="strip">${d.albums.slice(0,14).map(alCard).join('')}</div><button class="sec" type="button" data-go="artist" data-id="${a.id}" id="nvall">Voir tout l'artiste</button>`}catch(e){if(tok===dTok)box.innerHTML=''}}
document.addEventListener('click',e=>{const g=e.target.closest('#nvdisc [data-go],#nva a');if(g&&typeof closeNow==='function')closeNow()},true);
/* le nom de l'artiste est cliquable dans le lecteur */
$('#nva').style.cursor='pointer';$('#nva').addEventListener('click',async()=>{if(!cur)return;const A=await findArtists(artistOfCur(cur),2).catch(()=>[]);if(!A[0])return;closeNow();go('artist',{id:A[0].id})});

/* ================= Commandes (touches média, notification, widgets, mini-lecteur) ================= */
let userPause=0,want=false;
function playOrPause(want_){if(!cur)return;const p=isPlaying();if(want_===p)return;togglePlay()}
window.szCmd=c=>{try{
 if(c==='play'){userPause=0;want=true;playOrPause(true)}
 else if(c==='pause'){userPause=Date.now();want=false;playOrPause(false)}
 else if(c==='toggle'){isPlaying()?window.szCmd('pause'):window.szCmd('play')}
 else if(c==='next')next(1);else if(c==='prev'){if(posDur()[0]>4)seekTo(0);else next(-1)}
 else if(c==='like'&&cur){toggleLike(cur);sidebar();pushState(true)}
 else if(c.startsWith&&c.startsWith('seek:'))seekTo(+c.slice(5))}catch(e){}};
function seekTo(s){if(!cur)return;try{if(cur.yt)AY().seekTo(s,true);else vid.currentTime=s}catch(e){}}
document.addEventListener('pointerdown',e=>{if(e.target.closest('#play,#mplay,#nplay'))userPause=Date.now()},true);
document.addEventListener('keydown',e=>{if(e.code==='Space')userPause=Date.now()},true);
/* si le système met la lecture en pause à cause de l'arrière-plan (Android), on la relance */
setInterval(()=>{if(!cur)return;const p=isPlaying();if(p)want=true;
 if(want&&!p&&document.hidden&&Date.now()-userPause>4000){try{cur.yt?AY().playVideo():vid.play()}catch(e){}}},1500);

/* ---- MediaSession : touches média Windows, écran verrouillé Android ---- */
const MS='mediaSession'in navigator?navigator.mediaSession:null;
if(MS){const set=(a,f)=>{try{MS.setActionHandler(a,f)}catch(e){}};
 set('play',()=>window.szCmd('play'));set('pause',()=>window.szCmd('pause'));set('nexttrack',()=>window.szCmd('next'));set('previoustrack',()=>window.szCmd('prev'));
 set('seekto',d=>{if(d&&d.seekTime!=null)seekTo(d.seekTime)});set('seekbackward',()=>seekTo(Math.max(0,posDur()[0]-10)));set('seekforward',()=>seekTo(posDur()[0]+10))}
let lastMeta='';
function metaUI(t,u){if(!MS||!t)return;const k=t.title+'|'+t.by+'|'+u;if(k===lastMeta)return;lastMeta=k;
 try{const art=u?[96,256,512].map(s=>({src:(window.artSz?artSz(u,s):u),sizes:s+'x'+s})):[];MS.metadata=new MediaMetadata({title:t.title,artist:t.by,album:"Stream'z",artwork:art})}catch(e){}}

/* ---- état envoyé au pont natif Android et au mini-lecteur PC ---- */
let color=[128,128,128],coverU='',sk='',lastSend=0;
const rgbInt=c=>((255<<24)|(c[0]<<16)|(c[1]<<8)|c[2])|0;
function curColor(){const e=$('#cap');const v=e&&e.style.getPropertyValue('--pcr');if(v){const a=v.split(',').map(Number);if(a.length===3&&a.every(x=>x>=0))return a}return[128,128,128]}
function stateObj(){const [pos,dur]=posDur();return{title:cur?cur.title:'',by:cur?cur.by:'',cover:coverU,playing:isPlaying(),liked:cur?isLiked(cur):false,color:rgbInt(curColor()),rgb:curColor(),pos:Math.round(pos*1000),dur:Math.round(dur*1000)||0,has:!!cur}}
function pushState(force){const s=stateObj(),k=[s.title,s.by,s.cover,s.playing,s.liked,s.color,s.has].join('|'),drift=Math.abs(s.pos-(lastSend?lastSend:0))>0;
 const now=Date.now();if(!force&&k===sk&&now-lastSend<8000)return;sk=k;lastSend=now;
 try{if(window.StreamzNative&&StreamzNative.state)StreamzNative.state(JSON.stringify(s))}catch(e){}
 try{if(window.api&&window.api.mini)window.api.mini.state(s)}catch(e){}
 if(MS){try{MS.playbackState=s.has?(s.playing?'playing':'paused'):'none';if(s.dur>0)MS.setPositionState({duration:s.dur/1000,playbackRate:1,position:Math.min(s.pos/1000,s.dur/1000)})}catch(e){}}}
const _oc=window.onCover;
window.onCover=(t,u)=>{coverU=u||(t&&t.img)||'';if(_oc)_oc(t,u);metaUI(t,coverU);discFor(t);setTimeout(()=>pushState(true),400)};
setInterval(()=>pushState(false),1000);
if(window.StreamzNative&&StreamzNative.state)document.addEventListener('visibilitychange',()=>pushState(true));
if(window.api&&window.api.mini&&window.api.mini.onCmd)window.api.mini.onCmd(c=>window.szCmd(c));
window.api&&window.api.mini&&window.api.mini.onSettings&&0;

/* ---- widgets : mini-lecteur PC (3 tailles) / widgets d'écran d'accueil Android ---- */
(()=>{const b=$('#wdg');if(!b)return;
 if(window.api&&window.api.mini&&window.api.mini.open){b.innerHTML='<h4 class="sh">Widgets</h4><p class="s hint">Un mini-lecteur flottant avec pochette et commandes, toujours au premier plan. Commandes aussi dans la zone de notification et sur la barre des tâches.</p><div class="chips"><button type="button" class="chip" data-mw="0">Petit</button><button type="button" class="chip" data-mw="1">Moyen</button><button type="button" class="chip" data-mw="2">Grand</button></div>';
  b.addEventListener('click',e=>{const c=e.target.closest('[data-mw]');if(c){e.preventDefault();window.api.mini.open(+c.dataset.mw)}})}
 else if(window.StreamzNative&&StreamzNative.state)b.innerHTML='<h4 class="sh">Widgets</h4><p class="s hint">Maintiens ton doigt sur l\'écran d\'accueil, touche « Widgets », puis choisis Stream\'z : petit (2×1), moyen (4×2) ou grand (4×4). La couleur suit la pochette.</p>'})();
/* ---- rafraîchissement adaptatif : 120 Hz quand ça bouge, 60 Hz au repos ---- */
let hzHi=false,hzT=0;
function hz(hi){if(hi===hzHi)return;hzHi=hi;try{window.StreamzNative&&StreamzNative.hz&&StreamzNative.hz(hi)}catch(e){}}
['pointerdown','pointermove','wheel','touchmove','keydown'].forEach(ev=>addEventListener(ev,()=>{hz(true);clearTimeout(hzT);hzT=setTimeout(()=>hz(false),1600)},{passive:true,capture:true}));
addEventListener('scroll',()=>{hz(true);clearTimeout(hzT);hzT=setTimeout(()=>hz(false),1600)},{passive:true,capture:true});
/* hors écran : on coupe les animations décoratives pour économiser la batterie */
document.addEventListener('visibilitychange',()=>{document.documentElement.classList.toggle('bgpause',document.hidden)});
})();
