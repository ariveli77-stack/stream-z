/* Stream'z v7 : thèmes, couleurs de pochette, recherches récentes, bouton Pochette */
(()=>{'use strict';
const TH=[['blanc','Blanc',['#ffffff','#f0f0f3','#f0364f']],['noir','Noir',['#0b0b0d','#27272c','#ff4d6a']],['neon','Violet néon',['#0d0221','#ff2bd6','#00f0ff']],['nuit','Bleu nuit',['#0a1230','#1d3066','#ffd76e']],['couchant','Coucher de soleil',['#fff6ee','#ff5a36','#ffb347']],['foret','Forêt',['#07140e','#1b3b29','#3ddc97']]];
const TC={blanc:'#ffffff',noir:'#0b0b0d',neon:'#0d0221',nuit:'#0a1230',couchant:'#fff6ee',foret:'#07140e'};
const rnd=(a,b)=>a+Math.random()*(b-a);
function decor(n){const d=document.getElementById('decor');if(!d)return;let h='';
 if(n==='neon')h='<div class="nl"></div>';
 else if(n==='nuit'){let s=[];for(let i=0;i<90;i++)s.push(`${rnd(0,100).toFixed(1)}vw ${rnd(0,78).toFixed(1)}vh 0 ${rnd(0,1.4).toFixed(1)}px rgba(255,255,255,${rnd(.35,.95).toFixed(2)})`);
  h=`<div class="stars" style="box-shadow:${s.join(',')}"></div><div class="moon"></div>`;
  for(let i=0;i<5;i++)h+=`<div class="bird" style="top:${rnd(7,42).toFixed(0)}vh;width:${rnd(22,40).toFixed(0)}px;animation-duration:${rnd(38,75).toFixed(0)}s;animation-delay:-${rnd(0,60).toFixed(0)}s"><svg viewBox="0 0 34 14" style="animation-duration:${rnd(.35,.7).toFixed(2)}s"><path d="M0 7Q8-1 17 6Q26-1 34 7Q26 3 17 11Q8 3 0 7Z"/></svg></div>`}
 else if(n==='couchant')h='<div class="sun"></div>';
 else if(n==='foret'){for(let i=0;i<14;i++)h+=`<i class="leaf" style="left:${rnd(0,100).toFixed(0)}vw;animation-duration:${rnd(13,26).toFixed(0)}s;animation-delay:-${rnd(0,24).toFixed(0)}s;transform:scale(${rnd(.6,1.3).toFixed(2)})"></i>`}
 d.innerHTML=h}
function setTheme(n,persist){if(!TH.some(t=>t[0]===n))n='blanc';document.documentElement.dataset.theme=n;decor(n);
 try{localStorage.setItem('sz_theme',n)}catch(e){}
 const m=document.querySelector('meta[name=theme-color]');if(m)m.content=TC[n];
 document.querySelectorAll('#themes button').forEach(b=>b.classList.toggle('on',b.dataset.t===n));
 if(persist){DB.theme=n;saveSoon()}}
function setAnim(on){document.documentElement.dataset.anim=on?'on':'off';try{localStorage.setItem('sz_anim',on?'1':'0')}catch(e){}}
/* ---- couleur dominante de la pochette : appliquée au lecteur seulement ---- */
const cc=new Map();let ctok=0;
function dom(u){return new Promise(res=>{if(cc.has(u))return res(cc.get(u));const im=new Image();im.crossOrigin='anonymous';
 im.onload=()=>{let r=null;try{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,32,32);const d=x.getImageData(0,0,32,32).data,B={};
  for(let i=0;i<d.length;i+=4){const R=d[i],G=d[i+1],Bl=d[i+2],mx=Math.max(R,G,Bl),mn=Math.min(R,G,Bl),v=mx/255,s=mx?(mx-mn)/mx:0,w=(.12+s)*(v>.2&&v<.97?1:.3),k=(R>>4)+'_'+(G>>4)+'_'+(Bl>>4),o=B[k]||(B[k]={w:0,r:0,g:0,b:0});o.w+=w;o.r+=R*w;o.g+=G*w;o.b+=Bl*w}
  let best=null;for(const k in B)if(!best||B[k].w>best.w)best=B[k];if(best&&best.w>0)r=norm([best.r/best.w,best.g/best.w,best.b/best.w])}catch(e){}cc.set(u,r);res(r)};
 im.onerror=()=>{cc.set(u,null);res(null)};im.src=u})}
function norm([r,g,b]){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0,s=0,l=(mx+mn)/2;const d=mx-mn;
 if(d){s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}
 s=Math.max(s,.45);l=Math.min(Math.max(l,.36),.56);return hsl(h,s,l)}
function hsl(h,s,l){const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))))};return[f(0),f(8),f(4)]}
function hashCol(t){let x=0;const s=(t&&(t.title||'')+(t&&t.by||''))||'';for(let i=0;i<s.length;i++)x=(x*31+s.charCodeAt(i))%360;return hsl(x,.55,.46)}
function setPc(c){['#cap','#nowv'].forEach(q=>{const e=document.querySelector(q);if(!e)return;
 if(!c){['--pcr','--pca','--pcf','--pcx'].forEach(p=>e.style.removeProperty(p));return}
 e.style.setProperty('--pcr',c.join(','));e.style.setProperty('--pca','1');e.style.setProperty('--pcf',`rgb(${c.join(',')})`);
 const L=(.2126*c[0]+.7152*c[1]+.0722*c[2])/255;e.style.setProperty('--pcx',L>.6?'#111':'#fff')})}
window.onCover=(t,u)=>{const k=++ctok;if(!t){setPc(null);return}
 if(!u){setPc(hashCol(t));return}
 dom(window.artSz?artSz(u,120):u).then(c=>{if(k===ctok)setPc(c||hashCol(t))})};
/* ---- recherches récentes ---- */
let rs,idle;
const nz=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
function addRecent(q){q=String(q||'').trim();if(q.length<2)return;DB.recent=[q,...(DB.recent||[]).filter(x=>nz(x)!==nz(q))].slice(0,10);saveSoon()}
window.addRecent=addRecent;
function showRs(){const q=document.getElementById('q'),v=nz(q.value);let l=(DB.recent||[]).filter(x=>!v||nz(x).includes(v)&&nz(x)!==v);
 if(!l.length){rs.hidden=true;return}
 rs.innerHTML=`<div class="rh"><span>Recherches récentes</span><button type="button" data-clr>Effacer</button></div>`+l.map((x,i)=>`<div class="ri" role="button" tabindex="0" data-q="${esc(x)}">${ic('search','',15)}<span>${esc(x)}</span><button type="button" class="rx" data-del="${esc(x)}" aria-label="Retirer">✕</button></div>`).join('');rs.hidden=false}
function initRecent(){const q=document.getElementById('q'),sw=q.closest('.sw');rs=document.createElement('div');rs.id='rs';rs.hidden=true;sw.appendChild(rs);
 q.addEventListener('focus',showRs);q.addEventListener('click',showRs);
 q.addEventListener('input',()=>{showRs();clearTimeout(idle);idle=setTimeout(()=>addRecent(q.value),2800)});
 q.addEventListener('keydown',e=>{if(e.key==='Enter'){addRecent(q.value);rs.hidden=true}if(e.key==='Escape')rs.hidden=true});
 rs.addEventListener('mousedown',e=>e.preventDefault());
 rs.addEventListener('click',e=>{const d=e.target.closest('[data-del]');if(d){DB.recent=(DB.recent||[]).filter(x=>x!==d.dataset.del);saveSoon();showRs();return}
  if(e.target.closest('[data-clr]')){DB.recent=[];saveSoon();rs.hidden=true;return}
  const r=e.target.closest('[data-q]');if(r){q.value=r.dataset.q;rs.hidden=true;addRecent(r.dataset.q);go('search',{q:r.dataset.q,cat:'all'});q.blur()}});
 q.addEventListener('blur',()=>setTimeout(()=>{rs.hidden=true},120));
 document.addEventListener('click',e=>{if(V&&V.name==='search'&&e.target.closest('#res [data-act=play]'))addRecent(V.q)},true)}
/* ---- retour à la pochette ---- */
function initStage(){const b=document.getElementById('stback');if(b)b.onclick=e=>{e.stopPropagation();vmode='audio';applyStage();if(nowOpen)layoutNow()};
 document.addEventListener('keydown',e=>{if(e.key!=='v'&&e.key!=='V')return;if(e.ctrlKey||e.metaKey||e.altKey||inField()||!nowOpen||!cur||!(cur.yt||cur.video))return;vmode=vmode==='video'?'audio':'video';applyStage();layoutNow()})}
/* ---- lecture en arrière-plan (Android) ---- */
let bgS=null;
function initBg(){if(!window.StreamzNative||!StreamzNative.bg)return;
 setInterval(()=>{let on=false;try{on=!!cur&&isPlaying()}catch(e){}const k=on?(cur.title||'')+'|1':'0';if(k===bgS)return;bgS=k;try{StreamzNative.bg(on,on?`${cur.title} · ${cur.by||''}`:'')}catch(e){}},2500)}
/* ---- initialisation ---- */
window.v7Init=()=>{const tb=document.getElementById('themes');
 tb.innerHTML=TH.map(([id,n,c])=>`<button type="button" data-t="${id}"><i style="background:linear-gradient(90deg,${c[0]} 0 45%,${c[1]} 45% 70%,${c[2]} 70%)"></i>${n}</button>`).join('');
 tb.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b)setTheme(b.dataset.t,true)});
 setTheme(DB.theme||(()=>{try{return localStorage.getItem('sz_theme')}catch(e){return null}})()||'blanc',false);
 const an=document.getElementById('anim');an.checked=document.documentElement.dataset.anim!=='off';an.onchange=()=>setAnim(an.checked);
 initRecent();initStage();initBg();window.v7Theme=setTheme;if(window.acctInit)window.acctInit()};
})();
