if(!window.api){window.api={get:async(u,t)=>{const r=await fetch(u);if(!r.ok){let b='';try{b=(await r.text()).slice(0,300)}catch(e){}throw new Error('HTTP '+r.status+' '+b)}return t?r.text():r.json()},load:async()=>{try{return JSON.parse(localStorage.getItem('streams-data'))}catch(e){return null}},save:async d=>{try{localStorage.setItem('streams-data',JSON.stringify(d))}catch(e){}}};if('serviceWorker'in navigator&&/^https?:/.test(location.protocol)&&!window.Capacitor)navigator.serviceWorker.register('sw.js').catch(()=>{})}
const $=s=>document.querySelector(s),E=encodeURIComponent,G=(u,t)=>Promise.race([window.api.get(u,t),new Promise((_,r)=>setTimeout(()=>r(new Error('délai dépassé')),10000))]);
let vid=$('#vid');
const strip=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'');   // recherche sans accents
const EQ=s=>E(strip(s));
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmtN=n=>{n=+n||0;const f=(x,u)=>(x>=100?Math.round(x):x.toFixed(1)).toString().replace('.',',').replace(/,0$/,'')+' '+u;return n>=1e9?f(n/1e9,'Md'):n>=1e6?f(n/1e6,'M'):n>=1e3?f(n/1e3,'k'):String(n)};
const ownPlays=t=>{const k=key(t);return(DB.plays||[]).filter(p=>p.k===k).length};
const fmt=s=>{s=Math.floor(s||0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const ic=(n,c='',s=18)=>`<svg class="${c}" width="${s}" height="${s}" viewBox="0 0 24 24"><use href="#i-${n}"/></svg>`;
const REG={CI:"Côte d'Ivoire",FR:'France',SN:'Sénégal',CM:'Cameroun',BE:'Belgique',CA:'Canada',GB:'Royaume-Uni',US:'États-Unis'};
const CFG=window.STREAMZ_CONFIG||{};
let DB={likes:[],pl:[],kyt:'',kja:'',region:'CI',cache:{},art:{},chs:{},plays:[],aic:{},fade:{mode:'fade',len:4}},V={name:'home'},hist=[],LISTS={},LN=0,RT=0,Q={list:[],i:-1},cur=null,shuf=false,rep=0,vmode='audio',nowOpen=false,AH='https://discoveryprovider.audius.co';
const VIEWS={},ACTS={};
const save=()=>window.api.save(DB);
let svT;const saveSoon=()=>{clearTimeout(svT);svT=setTimeout(save,800)};
const KEY=()=>DB.kyt||CFG.ytKey||'';
const ytLink=t=>t&&t.yt?'https://www.youtube.com/watch?v='+t.yt:'';
const key=t=>t.yt||t.dl||t.url||t.arc||t.feed;
const slim=t=>({title:t.title,by:t.by,img:t.img,url:t.dl?undefined:t.url,video:t.video,yt:t.yt,arc:t.arc,feed:t.feed,live:t.live,dur:t.dur,clip:t.clip,views:t.views,cov:t.cov,vid:t.vid,dl:t.dl,dlok:t.dlok,dlurl:t.dlurl,cid:t.cid,ep:t.ep});
const isLiked=t=>DB.likes.some(x=>key(x)===key(t));
const T=o=>Object.assign({video:false},o);
const artistOf=t=>String(t.by||'').split(' · ')[0].trim();
function toast(m,ms=2800){let el=$('#toast');if(!el){el=document.createElement('div');el.id='toast';document.body.appendChild(el)}el.textContent=m;el.className='show';clearTimeout(toast.t);toast.t=setTimeout(()=>el.className='',ms)}
document.querySelectorAll('[data-ic]').forEach(e=>e.innerHTML=ic(e.dataset.ic,e.dataset.f?'f':'',+e.dataset.s||18));
$('#stph').innerHTML=ic('note','',44);
$('#reg').innerHTML=Object.entries(REG).map(([c,n])=>`<option value="${c}">${n}</option>`).join('');
/* ---------- YouTube (source principale) ---------- */
async function YTA(path,p){const kk=KEY();if(!kk)throw new Error('nokey');const j=await G(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams({...p,key:kk})}`);if(j.error)throw new Error(JSON.stringify(j.error));return j}
const dur=iso=>{const m=/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso||'')||[];return(+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0)};
const nrm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const BAD=/\b(cover|reaction|r[ée]action|karaok[eé]|tutorial|tuto|slowed|sped ?up|nightcore|8d|bass ?boost(?:ed)?|compilation|full album|album complet|type beat|1 ?hour|10 ?hours?)\b/i;
const SOFT=/\b(remix|live|en direct|concert|acoustic|acoustique|extended|mashup|medley)\b/i;
const LYR=/\b(lyrics?|paroles|audio|visuali[sz]er)\b/i;
const OFFV=/(official|officiel|officielle)[^)\]]{0,25}(video|vid[ée]o|clip|mv)|clip officiel|\bofficial mv\b|\(mv\)/i;
const hid=(r,o)=>{Object.keys(o).forEach(k=>Object.defineProperty(r,k,{value:o[k],writable:true}));return r};
/* nettoyage des titres YouTube : on retire « clip officiel », « official video », HD, hashtags… et on garde l'info utile (feat., remix, live) */
const NW=/^(?:official|officiel|officielle|officiels|clip|clips|video|videos|videoclip|audio|lyric|lyrics|lyrical|paroles|visuali[sz]er|music|musique|mv|hd|hq|4k|8k|full|explicit|nouveaute|nouveau|new|out|now|exclusive|exclu|premiere|version|et|and|\d{3,4}p?|[\W_]+)$/i;
const NOISEG=g=>{const w=nrm(g).split(' ').filter(Boolean);return w.length>0&&w.every(x=>NW.test(x))&&w.some(x=>/^(official|officiel|officielle|officiels|clip|clips|video|videos|videoclip|audio|lyric|lyrics|lyrical|paroles|visuali[sz]er|mv|hd|hq|4k|8k|explicit|nouveaute|exclusive|premiere|\d{3,4}p?)$/i.test(x))};
function cleanTitle(raw){let s=String(raw||'').replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&quot;/g,'"');
 s=s.replace(/#[\p{L}\d_]+/gu,' ');
 s=s.replace(/[\(\[\{]([^\)\]\}]*)[\)\]\}]/g,(m,g)=>NOISEG(g)?' ':m);
 s=s.replace(/\b(?:official|officiel(?:le)?)\s+(?:music\s+|lyrics?\s+|lyrical\s+)?(?:video|vid[ée]o|clip|audio|mv|visuali[sz]er|lyrics?)\b/gi,' ')
  .replace(/\b(?:clip|vid[ée]o|audio|lyrics?|paroles)\s+officiel(?:le)?\b/gi,' ')
  .replace(/\b(?:music|lyrics?|lyrical)\s+video\b/gi,' ').replace(/\bvid[ée]oclip\b/gi,' ').replace(/\bm\/v\b/gi,' ')
  .replace(/\b(?:full\s+hd|4k|8k|1080p|720p|hd|hq)\b/gi,' ').replace(/\b(?:official|officiel(?:le)?)\b/gi,' ');
 s=s.replace(/[\(\[\{]\s*[\)\]\}]/g,' ').replace(/\s{2,}/g,' ');
 const seg=s.split(/\s[|•]\s/).map(x=>x.trim()).filter(Boolean);if(seg.length>1&&seg[0].length>=3)s=seg[0];
 s=s.replace(/^[\s\-–—|:•·,.]+|[\s\-–—|:•·,]+$/g,'').replace(/\s{2,}/g,' ').trim();
 return s||String(raw||'').trim()}
function cleanChan(ch){let s=String(ch||''),v=/VEVO$/i.test(s);s=s.replace(/\s*-\s*Topic$/i,'').replace(/VEVO$/i,'');if(v)s=s.replace(/([a-zà-ÿ])([A-Z])/g,'$1 $2');
 s=s.replace(/\b(?:official|officiel(?:le)?|vevo)\b/ig,'').replace(/\s{2,}/g,' ').replace(/^[\s\-–—|]+|[\s\-–—|]+$/g,'').trim();return s||String(ch||'').replace(/\s*-\s*Topic$/i,'').trim()}
/* « Artiste - Titre » (ou « Titre - Artiste » quand le nom de la chaîne le montre) */
function splitAB(t,ch,by){const m=t.match(/^(.{2,40}?)\s[-–—]\s(.{2,})$/);if(!m)return{t,by,own:false};
 let a=m[1].trim(),b=m[2].trim();const nc=nrm(ch);
 if(nc&&nrm(b).length>1&&nc.includes(nrm(b))&&!nc.includes(nrm(a)))[a,b]=[b,a];
 return{t:b,by:a,own:!!nc&&nc.includes(nrm(a))}}
function ytTrack(i){
 const sn=i.snippet,ch=sn.channelTitle||'',raw=sn.title||'';
 const r=splitAB(cleanTitle(raw),ch,cleanChan(ch)),t=r.t,by=r.by,own=r.own;
 const th=sn.thumbnails,clip=(OFFV.test(raw)||/vevo$/i.test(ch))&&!LYR.test(raw)&&!/-\s*Topic$/i.test(ch);
 return hid(T({title:t,by,img:(th.maxres||th.high||th.medium||th.default).url,yt:i.id.videoId||i.id,video:true,dur:dur(i.contentDetails&&i.contentDetails.duration),clip,views:+(i.statistics&&i.statistics.viewCount)||0}),{_raw:raw,_ch:ch,_own:own,_cid:sn.channelId,_subs:0})
}
/* vidéos (catégorie Vidéos) : titre nettoyé ; « Artiste - Titre » seulement pour les vidéos de musique */
function ytVid(i){const sn=i.snippet,th=sn.thumbnails||{},ch=sn.channelTitle||'';
 let r={t:cleanTitle(sn.title),by:cleanChan(ch),own:false};if(sn.categoryId==='10')r=splitAB(r.t,ch,r.by);
 return hid(T({title:r.t,by:r.by,img:(th.maxres||th.high||th.medium||th.default||{}).url,yt:i.id.videoId||i.id,video:true,vid:true,dur:dur(i.contentDetails&&i.contentDetails.duration),views:+(i.statistics&&i.statistics.viewCount)||0}),{_raw:sn.title||'',_ch:ch,_own:false,_cid:sn.channelId,_subs:0})}
/* abonnés des chaînes (1 unité de quota pour 50 chaînes, mis en cache 7 jours) */
async function chanSubs(items){
 const C=DB.chs||(DB.chs={}),fresh=id=>C[id]&&Date.now()-C[id].t<7*864e5,need=[...new Set(items.map(t=>t._cid).filter(Boolean))].filter(id=>!fresh(id));
 for(let i=0;i<need.length;i+=50){const part=need.slice(i,i+50);
  try{const j=await YTA('channels',{part:'statistics',id:part.join(',')});(j.items||[]).forEach(c=>{C[c.id]={s:+(c.statistics&&c.statistics.subscriberCount)||0,t:Date.now()}})}catch(e){}
  part.forEach(id=>{if(!C[id])C[id]={s:0,t:Date.now()}})}
 const ks=Object.keys(C);if(ks.length>1500)ks.sort((a,b)=>C[a].t-C[b].t).slice(0,300).forEach(k=>delete C[k]);
 items.forEach(t=>{t._subs=(C[t._cid]&&C[t._cid].s)||0})
}
/* Classement : le plus populaire d'abord = abonnés de la chaîne (priorité) + vues + pertinence ; pénalise covers, lives, paroles… */
function rankTracks(items,q,o){
 const toks=nrm(q).split(' ').filter(x=>x.length>1),n=items.length||1,sq=SOFT.test(q),lq=LYR.test(q),seen=new Set();
 return items.map((t,idx)=>{
  const hay=nrm(t._raw+' '+t._ch),hit=toks.length?toks.filter(w=>hay.includes(w)).length/toks.length:1;
  let s=1.5*Math.log10(t._subs+1)+Math.log10(t.views+1)+(n-idx)/n*2+(hit===1?1.5:hit>=.5?0:-4);
  if(t.clip)s+=o.clip?3:1.2;
  if(/vevo$/i.test(t._ch))s+=.8;if(t._own)s+=.8;
  if(/-\s*Topic$/i.test(t._ch))s+=o.clip?-3:.2;
  if(!sq&&SOFT.test(t._raw))s-=1.5;if(!lq&&LYR.test(t._raw))s-=o.clip?3:1;
  return{t,s}}).sort((a,b)=>b.s-a.s).map(x=>x.t)
  .filter(t=>{const k=o.video?t.yt:nrm(t.by+' '+t.title);if(seen.has(k))return false;seen.add(k);return true})
}
async function ytSearch(q,o={}){
 q=strip(q);
 const run=async cat=>{
  const p={part:'snippet',type:'video',maxResults:50,q:q+(o.clip?' clip officiel':'')+(o.pod?' podcast':''),videoEmbeddable:'true',videoSyndicated:'true',regionCode:DB.region};
  if(o.pod)p.videoDuration='long';else if(cat&&!o.video)p.videoCategoryId='10';
  if(o.after)p.publishedAfter=o.after;if(o.order)p.order=o.order;
  const s=await YTA('search',p),ids=s.items.map(i=>i.id.videoId).filter(Boolean);if(!ids.length)return[];
  const v=await YTA('videos',{part:'snippet,contentDetails,status,statistics',id:ids.join(',')}),ord=new Map(ids.map((id,k)=>[id,k]));
  v.items.sort((a,b)=>ord.get(a.id)-ord.get(b.id));
  const ok=v.items.filter(i=>i.status.embeddable);
  if(o.pod)return ok.map(ytTrack).slice(0,o.max||25);
  const it=ok.map(o.video?ytVid:ytTrack);await chanSubs(it);
  const f=o.video?it.filter(t=>t.dur>=20&&t.dur<=10800):it.filter(t=>t.dur>=60&&t.dur<=900&&(BAD.test(q)||!BAD.test(t._raw)));
  return rankTracks(f,q,o).slice(0,o.max||30)
 };
 let r=await run(true);if(!o.pod&&!o.video&&r.length<5)r=await run(false);return r
}
async function ytChart(cat='10',asVid=false){
 for(const r of [DB.region,'FR','US']){
  try{const p={part:'snippet,contentDetails,status,statistics',chart:'mostPopular',regionCode:r,maxResults:50};if(cat)p.videoCategoryId=cat;
   const v=await YTA('videos',p),ok=v.items.filter(i=>i.status.embeddable);
   const it=asVid?ok.map(ytVid).filter(t=>t.dur>=20):ok.map(ytTrack).filter(t=>t.dur>=60&&t.dur<=900);if(it.length>=8)return it}catch(e){if(/quota|keyInvalid|API key/i.test(e.message))throw e}
 }return[]
}
async function cached(k,ttl,fn){const c=DB.cache[k];if(c&&Date.now()-c.t<ttl)return c.v;const v=await fn();DB.cache[k]={t:Date.now(),v:v.map(slim)};const ks=Object.keys(DB.cache);if(ks.length>140)ks.sort((a,b)=>DB.cache[a].t-DB.cache[b].t).slice(0,40).forEach(x=>delete DB.cache[x]);saveSoon();return v}
const errMsg=e=>{const m=e.message||'';return m==='nokey'?'Ajoute ta clé YouTube dans Réglages pour les titres complets.':/quotaExceeded/.test(m)?'Quota YouTube du jour atteint : il se renouvelle chaque nuit. Les autres sources restent disponibles.':/keyInvalid|API key not valid/.test(m)?'Clé YouTube invalide : vérifie-la dans Réglages.':/accessNotConfigured|has not been used|SERVICE_DISABLED/.test(m)?"L'API « YouTube Data API v3 » n'est pas activée sur ton projet Google.":'Source indisponible pour le moment.'};
/* ---------- Sources libres (complément) ---------- */
const both=async(fn,q)=>{let r=await fn(strip(q));if(!r.length&&strip(q)!==q)r=await fn(q);return r};
const F={
 async audius(q){const j=await G(`${AH}/v1/tracks/search?query=${EQ(q)}&app_name=streamz`);return j.data.map(t=>T({title:t.title,by:t.user.name,img:t.artwork&&t.artwork['480x480'],url:`${AH}/v1/tracks/${t.id}/stream?app_name=streamz`,dur:t.duration,dlok:!!(t.download&&t.download.is_downloadable),views:+t.play_count||0}))},
 async audiusTrend(){const j=await G(`${AH}/v1/tracks/trending?app_name=streamz&limit=14`);return j.data.map(t=>T({title:t.title,by:t.user.name,img:t.artwork&&t.artwork['480x480'],url:`${AH}/v1/tracks/${t.id}/stream?app_name=streamz`,dur:t.duration,dlok:!!(t.download&&t.download.is_downloadable),views:+t.play_count||0}))},
 async jamendo(q){if(!DB.kja)return[];const j=await G(`https://api.jamendo.com/v3.0/tracks/?client_id=${DB.kja}&format=json&limit=15&search=${EQ(q)}&audioformat=mp32`);return j.results.map(t=>T({title:t.name,by:t.artist_name,img:t.image,url:t.audio,dur:t.duration,dlurl:t.audiodownload_allowed?t.audiodownload:undefined}))},
 async archive(q){const j=await G(`https://archive.org/advancedsearch.php?q=${EQ(q)}+AND+mediatype:audio&fl[]=identifier&fl[]=title&fl[]=creator&rows=15&output=json`);return j.response.docs.map(d=>T({title:d.title,by:d.creator||'Internet Archive',img:`https://archive.org/services/img/${d.identifier}`,arc:d.identifier}))},
 async clips(q){const j=await G(`https://itunes.apple.com/search?term=${EQ(q)}&media=musicVideo&entity=musicVideo&limit=15`);return j.results.filter(t=>t.previewUrl).map(t=>T({title:t.trackName,by:t.artistName+' · extrait',img:t.artworkUrl100.replace('100x100','400x400'),url:t.previewUrl,video:true}))},
 async itunes(q){const j=await G(`https://itunes.apple.com/search?term=${EQ(q)}&media=music&entity=song&limit=15`);return j.results.filter(t=>t.previewUrl).map(t=>T({title:t.trackName,by:t.artistName+' · extrait 30 s',img:t.artworkUrl100.replace('100x100','400x400'),url:t.previewUrl}))},
 pods:q=>both(async s=>{const j=await G(`https://itunes.apple.com/search?term=${E(s)}&media=podcast&entity=podcast&limit=20`);return j.results.filter(t=>t.feedUrl).map(t=>T({title:t.collectionName,by:t.artistName,img:t.artworkUrl600||t.artworkUrl100,feed:t.feedUrl,cid:t.collectionId}))},q),
 radio:q=>both(async s=>F._r(await G(`https://de1.api.radio-browser.info/json/stations/search?name=${E(s)}&limit=25&hidebroken=true&order=votes&reverse=true`)),q),
 async radioTop(){return F._r(await G('https://de1.api.radio-browser.info/json/stations/topvote/30'))},
 async radioCC(){return F._r(await G(`https://de1.api.radio-browser.info/json/stations/bycountrycodeexact/${DB.region}?limit=30&hidebroken=true&order=votes&reverse=true`))},
 _r:j=>j.filter(s=>s.url_resolved&&(location.protocol!=='https:'||s.url_resolved.startsWith('https'))).map(s=>T({title:s.name,by:[s.country,(s.tags||'').split(',')[0]].filter(Boolean).join(' · '),img:s.favicon,url:s.url_resolved,live:true}))
};
G('https://api.audius.co').then(j=>{if(j.data&&j.data[0])AH=j.data[0]}).catch(()=>{});
/* ---------- Pochettes : on cherche la pochette / l'affiche officielle sur internet, jamais l'image de la vidéo ---------- */
function jsonp(u){return new Promise((res,rej)=>{const cb='jp'+Date.now()+Math.floor(Math.random()*1e5),sc=document.createElement('script');let to;const cl=()=>{clearTimeout(to);delete window[cb];sc.remove()};to=setTimeout(()=>{cl();rej(new Error('timeout'))},7000);window[cb]=d=>{cl();res(d)};sc.onerror=()=>{cl();rej(new Error('jsonp'))};sc.src=u+(u.includes('?')?'&':'?')+'output=jsonp&callback='+cb;document.head.appendChild(sc)})}
const near=(a,b)=>{const x=nrm(a),y=nrm(b);return !!x&&!!y&&(x.includes(y)||y.includes(x))};
let pq=0;const pw=[];const slot=()=>new Promise(r=>{const g=()=>{if(pq<4){pq++;r()}else pw.push(g)};g()}),relSlot=()=>{pq--;const n=pw.shift();if(n)n()};
const inflight={};
function findPoster(t){const k=key(t);return inflight[k]||(inflight[k]=Promise.race([posterJob(t,k),new Promise(r=>setTimeout(()=>r(null),22000))]).finally(()=>{delete inflight[k]}))}
async function posterJob(t,k){
 const A=DB.art||(DB.art={}),c=A[k];if(c&&(c.u||Date.now()-c.t<3*864e5))return c.u||null;
 const clean=x=>String(x||'').replace(/\s*[\(\[].*?[\)\]]/g,'').replace(/\s*[,&xX]?\s*(feat|ft)\.?\s.*$/i,'').trim();
 const artist=clean(artistOf(t)),title=clean(t.title);let u=null;
 await slot();
 try{
  try{const j=await G(`https://itunes.apple.com/search?term=${EQ(artist+' '+title)}&media=music&entity=song&limit=10`);
   const r=j.results.find(r=>near(r.trackName,title)&&near(r.artistName,artist))||(nrm(title).length>7?j.results.find(r=>near(r.trackName,title)):0);
   if(r&&r.artworkUrl100)u=r.artworkUrl100.replace(/\d+x\d+bb/,'600x600bb')}catch(e){}
  if(!u)try{const url=`https://api.deezer.com/search?q=${EQ(`artist:"${artist}" track:"${title}"`)}&limit=8`;let j;try{j=await G(url)}catch(e){j=await jsonp(url)}
   const d=j.data||[],r=d.find(r=>near(r.title,title)&&near(r.artist&&r.artist.name,artist))||(nrm(title).length>7?d.find(r=>near(r.title,title)):0);
   if(r&&r.album)u=r.album.cover_xl||r.album.cover_big||r.album.cover_medium||null}catch(e){}
  if(!u&&artist&&title)try{const j=await G(`https://musicbrainz.org/ws/2/release-group/?query=${EQ(`artist:"${artist}" AND releasegroup:"${title}"`)}&fmt=json&limit=3`);
   const r=(j['release-groups']||[]).find(r=>near(r.title,title));if(r)u=`https://coverartarchive.org/release-group/${r.id}/front-500`}catch(e){}
 }finally{relSlot()}
 A[k]={u:u||'',t:Date.now()};const ks=Object.keys(A);if(ks.length>1500)ks.sort((a,b)=>A[a].t-A[b].t).slice(0,250).forEach(x=>delete A[x]);saveSoon();return u
}
/* taille d'une pochette : iTunes jusqu'à 3000 px, Deezer jusqu'à 1900 px, Cover Art Archive jusqu'à 1200 px */
function artSz(u,n){if(!u)return u;u=String(u);
 if(/\/\d+x\d+bb(?:-\d+)?\.(jpg|png|webp)/.test(u))return u.replace(/\/\d+x\d+bb/,'/'+Math.min(n,3000)+'x'+Math.min(n,3000)+'bb');
 if(/dzcdn\.net\/images\/.*\/\d+x\d+-/.test(u)){const m=Math.min(n,1900);return u.replace(/\/\d+x\d+-/,'/'+m+'x'+m+'-')}
 if(/coverartarchive\.org\/.*front/.test(u))return u.replace(/front(-\d+)?$/,'front-'+(n>=1000?1200:500));
 return u}
const TRK={};
const VIDCTX=()=>V.name==='videos'||(V.name==='search'&&V.cat==='video');
const isCover=t=>!!t.yt&&!t.vid&&!VIDCTX();
const cvHTML=t=>{TRK[key(t)]=t;const c=t.cov;return `<span class="cv${c?' ok':''}" data-k="${esc(key(t))}"><span class="pph"><img src="mark.png" alt=""></span>${c?`<img class="po" src="${esc(c)}" alt="" onerror="this.remove()">`:''}</span>`};
const IOB='IntersectionObserver'in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){IOB.unobserve(e.target);loadCover(e.target)}}),{rootMargin:'250px'}):null;
function loadCover(el){const t=TRK[el.dataset.k];if(!t)return;findPoster(t).then(u=>{if(!u&&t.img&&el.isConnected&&!el.querySelector('img.po')){el.classList.add('fr','ok');el.insertAdjacentHTML('beforeend',`<img class="fb" src="${esc(t.img)}" alt=""><img class="po" src="${esc(t.img)}" alt="" onerror="this.parentNode.classList.remove('fr','ok')">`);return}if(u&&el.isConnected&&!el.querySelector('img.po')){const g=document.createElement('img');g.className='po';g.alt='';g.onload=()=>el.classList.add('ok');g.onerror=()=>g.remove();g.src=u;el.appendChild(g);t.cov=u}}).catch(()=>{})}
function hydrateCovers(root=document){root.querySelectorAll('.cv:not([data-h])').forEach(el=>{el.dataset.h=1;if(el.querySelector('img.po'))return;IOB?IOB.observe(el):loadCover(el)})}
let mto;new MutationObserver(()=>{clearTimeout(mto);mto=setTimeout(()=>hydrateCovers(),60)}).observe(document.body,{childList:true,subtree:true});
/* ---------- « Vous devriez apprécier ceci » : dernières sorties, selon tes goûts ---------- */
async function newReleases(){
 const cnt={};[...DB.likes.map(artistOf),...(DB.plays||[]).slice(0,80).map(p=>p.by)].forEach(a=>{if(a)cnt[a]=(cnt[a]||0)+1});
 const fav=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,2);
 const after=new Date(Date.now()-21*864e5).toISOString().slice(0,10)+'T00:00:00Z';
 const base=DB.region==='FR'?['nouveauté rap français','nouveau single pop']:DB.region==='CI'?['nouveau afrobeats','nouveau coupé décalé']:['new music this week','new single'];
 const qs=[...fav.map(a=>a+' nouveau'),...base].slice(0,3);
 const res=await Promise.allSettled(qs.map(q=>ytSearch(q,{after,order:'viewCount',max:12})));
 const seen=new Set(),out=[],favn=fav.map(nrm);
 res.flatMap(r=>r.value||[]).forEach(t=>{const k=nrm(artistOf(t)+' '+t.title);if(seen.has(t.yt)||seen.has(k)||t.dur<90||t.dur>600)return;seen.add(t.yt);seen.add(k);
  t._s=Math.log10((t.views||0)+10)+(favn.includes(nrm(artistOf(t)))?1.5:0);out.push(t)});
 return out.sort((a,b)=>b._s-a._s).slice(0,18).map(t=>{delete t._s;return t})}
/* ---------- Rendu ---------- */
const reg=a=>{const id='l'+(++LN);LISTS[id]=a;return id};
const im=t=>isCover(t)?cvHTML(t):(t.img?`<img src="${esc(t.img)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`:'<img alt="" style="visibility:hidden">');
const nmB=t=>{const v=+t.views||0;if(v>0)return `<span class="nm" title="${v.toLocaleString('fr-FR')} écoutes">${ic('play','f',9)}${fmtN(v)}</span>`;const o=ownPlays(t);return o?`<span class="nm" title="Tu l'as écouté ${o} fois">${ic('play','f',9)}×${o}</span>`:''};
function row(l,i,t,o={}){const on=cur&&key(cur)===key(t);
 return `<div class="row${on?' on':''}" data-tip="${esc(t.title)}" data-tip2="${esc(t.by)}" data-act="play" data-l="${l}" data-i="${i}">${o.rank?`<span class="rk">${o.rank}</span>`:''}${im(t)}<div class="tx"><span class="t">${esc(t.title)}</span><span class="s">${esc(t.by)}${t.feed?' · podcast':''}</span></div>
 ${t.feed||t.live?'':nmB(t)}${t.dur?`<span class="du">${fmt(t.dur)}</span>`:''}${t.feed?'':`<button class="ib${isLiked(t)?' liked':''}" data-act="like" data-l="${l}" data-i="${i}" aria-label="J'aime">${ic('heart','',16)}</button>`}
 ${t.feed||t.live?'':`<button class="ib" data-act="dl" data-l="${l}" data-i="${i}" aria-label="Télécharger" title="Télécharger">${ic('dl','',16)}</button>`}
 ${o.rm?`<button class="ib" data-act="rm" data-i="${i}" aria-label="Retirer">${ic('x','',15)}</button>`:(t.feed?'':`<button class="ib" data-act="add" data-l="${l}" data-i="${i}" aria-label="Ajouter à une playlist">${ic('plus','',16)}</button>`)}</div>`}
const card=(l,i,t,o={})=>{const sq=o.sq||isCover(t)||!t.video;return `<button class="card${sq?' sq':''}${o.clip?' clip':''}" data-tip="${esc(t.title)}" data-tip2="${esc(t.by)}" data-act="play" data-l="${l}" data-i="${i}"><div class="im">${o.clip?'<span class="bdg">CLIP</span>':''}${o.badge?`<span class="bdg nw">${o.badge}</span>`:''}${im(t)}</div><b>${esc(t.title)}</b><span class="s">${esc(t.by)}</span></button>`};
const greet=()=>{const h=new Date().getHours();return h<5?'Bonne nuit':h<18?'Bonjour':'Bonsoir'};
const errBox=e=>`<div class="note">${esc(errMsg(e))}</div>`;
function sidebar(){
 document.querySelectorAll('[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===V.name||(b.dataset.v==='ai'&&V.name==='aipl')));
 $('#pls').innerHTML=`<button class="nav pl${V.name==='coll'&&V.id==='likes'?' on':''}" data-go="coll" data-id="likes"><span>${ic('heart','',16)}Titres likés</span><small>${DB.likes.length}</small></button>`+
 DB.pl.map(p=>`<button class="nav pl${V.name==='coll'&&V.id===p.id?' on':''}" data-go="coll" data-id="${p.id}"><span>${ic('list','',16)}${esc(p.name)}</span><small>${p.tracks.length}</small></button>`).join('');
}
/* navigation : historique réel (le bouton retour d'Android / du navigateur fonctionne) */
let nowPush=false,ignorePop=0;
function go(name,extra={},push=true){if(push){hist.push(V);try{history.pushState({v:1},'')}catch(e){}}V=Object.assign({name},extra);render()}
function goBack(){if(hist.length)history.back();else go('home',{},false)}
addEventListener('popstate',()=>{if(ignorePop){ignorePop--;return}if(nowOpen){closeNow(true);return}if(hist.length){V=hist.pop();render()}});
function render(){RT++;LISTS={};LN=0;sidebar();$('#main').scrollTop=0;(VIEWS[V.name]||home)()}
function sec(m,title,items,o={}){if(!items||!items.length)return;const l=reg(items),d=document.createElement('section');
 d.innerHTML=`<h2>${title}</h2>`+(o.list?`<div class="list${o.one?' one':''}">${items.map((t,i)=>row(l,i,t,{rank:o.rank?i+1:0})).join('')}</div>`:`<div class="grid">${items.map((t,i)=>card(l,i,t,o)).join('')}</div>`);m.appendChild(d)}
const backBtn=`<button class="ib bk" data-act="back" aria-label="Retour">${ic('back','',20)}</button>`;
function nrShelf(items){const el=$('#nr');if(!el)return;const l=reg(items);el.hidden=false;
 el.innerHTML=`<div class="shh"><div><h2>Vous devriez apprécier ceci</h2><span class="s">Les dernières sorties, choisies pour toi</span></div><div class="arr"><button class="ib" data-act="nrl" aria-label="Précédent">${ic('back','',20)}</button><button class="ib" data-act="nrr" aria-label="Suivant" style="transform:scaleX(-1)">${ic('back','',20)}</button></div></div><div class="strip" id="nrs">${items.map((t,i)=>card(l,i,t,{sq:1,badge:'NOUVEAU'})).join('')}</div>`;
 const st=$('#nrs');let hold=false;['mouseenter','touchstart','focusin','pointerdown'].forEach(ev=>st.addEventListener(ev,()=>{hold=true}));['mouseleave','touchend','focusout'].forEach(ev=>st.addEventListener(ev,()=>{hold=false}));
 clearInterval(window.nrTimer);window.nrTimer=setInterval(()=>{const s=$('#nrs');if(!s){clearInterval(window.nrTimer);return}if(hold||document.hidden)return;
  if(s.scrollLeft+s.clientWidth>=s.scrollWidth-4)s.scrollTo({left:0,behavior:'smooth'});else s.scrollBy({left:176,behavior:'smooth'})},4500)}
ACTS.nrl=()=>{const s=$('#nrs');s&&s.scrollBy({left:-s.clientWidth*.85,behavior:'smooth'})};
ACTS.nrr=()=>{const s=$('#nrs');s&&s.scrollBy({left:s.clientWidth*.85,behavior:'smooth'})};
/* infobulle : titre et artiste en entier au survol quand le texte est tronqué */
const tipEl=document.createElement('div');tipEl.id='tip';document.body.appendChild(tipEl);let tipT=0;
const tipHide=()=>{clearTimeout(tipT);tipEl.style.display='none'};
document.addEventListener('mouseover',e=>{const el=e.target.closest&&e.target.closest('[data-tip]');clearTimeout(tipT);if(!el){tipEl.style.display='none';return}
 tipT=setTimeout(()=>{const cut=[...el.querySelectorAll('b,.t,.s')].some(x=>x.scrollWidth>x.clientWidth+1);if(!cut)return;
  tipEl.innerHTML=`<b>${el.dataset.tip}</b>${el.dataset.tip2?'<br><span>'+el.dataset.tip2+'</span>':''}`;tipEl.style.display='block';tipPos(e)},350)});
document.addEventListener('mousemove',e=>{if(tipEl.style.display==='block')tipPos(e)});
document.addEventListener('mouseout',e=>{if(!e.relatedTarget||!e.relatedTarget.closest||!e.relatedTarget.closest('[data-tip]'))tipHide()});
document.addEventListener('scroll',tipHide,true);document.addEventListener('mousedown',tipHide,true);
function tipPos(e){const w=tipEl.offsetWidth,h=tipEl.offsetHeight;tipEl.style.left=Math.max(8,Math.min(e.clientX+14,innerWidth-w-8))+'px';tipEl.style.top=Math.max(8,Math.min(e.clientY+18,innerHeight-h-8))+'px'}
/* sélection selon le moment de la journée, ton pays, tes goûts et les tendances */
function dayPart(){const h=new Date().getHours();return h<5?['night','Pour la nuit','slow rnb night songs','chill night songs']:h<11?['morning','Pour bien démarrer la journée','feel good morning hits','happy upbeat hits']:h<14?['noon','Pour le déjeuner','chill afro lunch hits','acoustic chill hits']:h<18?['aft','Pour l\'après-midi','hits afternoon vibes','pop hits']:h<22?['eve','Pour la soirée','party hits','afrobeats party hits']:['late','Pour finir la journée','slow rnb night songs','chill night songs']}
async function dayMix(){const d=dayPart(),loc=DB.region==='CI'?'coupé décalé afrobeats':DB.region==='FR'?'rap français':'afrobeats',arts=[...new Set(DB.likes.map(artistOf).filter(Boolean))].slice(0,3);
 const qs=[d[2],d[3],loc+' hits',...arts.map(a=>a+' hits')].filter(Boolean).slice(0,5),r=await Promise.allSettled(qs.map(q=>ytSearch(q,{max:10})));
 const seen=new Set(),out=[];const lists=r.map(x=>x.value||[]);for(let i=0;i<12;i++)for(const l of lists){const t=l[i];if(t&&t.dur>=110&&t.dur<=420&&!seen.has(key(t))){seen.add(key(t));out.push(t)}}return out.slice(0,24)}
function dpShelf(items){const el=$('#dp');if(!el)return;const l=reg(items),d=dayPart();el.hidden=false;
 el.innerHTML=`<h2>${esc(d[1])}</h2><p class="s">Choisi selon l'heure, les tendances et tes goûts</p><div class="strip">${items.map((t,i)=>card(l,i,t)).join('')}</div>`}
async function home(){
 const tok=RT,m=$('#main');m.innerHTML=`<h1>${greet()}</h1><p class="sub">${KEY()?'Classements musique · '+REG[DB.region]:'Active YouTube pour écouter les titres complets.'}</p>
 <div class="chips"><button class="chip" data-v="ai">${ic('ai','',14)} Playlists IA</button><button class="chip" data-v="mix">${ic('mix','',14)} Mixage</button><button class="chip" data-v="videos">${ic('video','',14)} Vidéos</button></div><section class="shelf" id="dp" hidden></section><section class="shelf" id="nr" hidden></section>`;
 if(KEY())cached('dp:'+DB.region+':'+dayPart()[0]+':'+Math.floor(Date.now()/(3*3600e3)),3*3600e3,dayMix).then(x=>{if(tok===RT&&x&&x.length>3)dpShelf(x)}).catch(()=>{});
 if(KEY())cached('nr:'+DB.region+':'+DB.likes.length+':'+(DB.plays||[]).length%20,6*3600e3,newReleases).then(x=>{if(tok===RT&&x&&x.length>3)nrShelf(x)}).catch(()=>{});
 if(!KEY()){m.insertAdjacentHTML('beforeend',`<div class="note"><b>Titres complets et clips officiels</b><br>Ajoute une clé gratuite « YouTube Data API v3 » dans <a href="#" data-act="cfg" style="color:var(--ac)">Réglages</a> pour débloquer les classements, les suggestions et la lecture complète. En attendant, voici des sources libres.</div>`);
  const [a,r,p]=await Promise.allSettled([F.audiusTrend(),F.radioTop(),F.pods('actualités')]);if(tok!==RT)return;
  sec(m,'Tendances libres (Audius)',a.value);sec(m,'Radios populaires',r.value&&r.value.slice(0,14),{sq:1});sec(m,'Podcasts à découvrir',p.value&&p.value.slice(0,14),{sq:1});return}
 let chart;try{chart=await cached('chart:'+DB.region,3*3600e3,()=>ytChart('10'))}catch(e){if(tok===RT)m.insertAdjacentHTML('beforeend',errBox(e));return}
 if(tok!==RT)return;if(!chart.length){m.insertAdjacentHTML('beforeend','<p class="msg">Aucun classement disponible pour ce pays.</p>');return}
 const hl=reg(chart.slice(0,3));m.insertAdjacentHTML('beforeend',`<div class="hero">${chart.slice(0,3).map((t,i)=>`<button class="hb" data-tip="${esc(t.title)}" data-tip2="${esc(t.by)}" data-act="play" data-l="${hl}" data-i="${i}">${im(t)}<div class="hg"><b>${esc(t.title)}</b><span>${esc(t.by)}</span></div></button>`).join('')}</div>`);
 sec(m,'Top musique',chart.slice(0,10),{list:1,rank:1});
 sec(m,'Clips populaires',chart.slice(10,34),{clip:1});
 const arts=[...new Set(DB.likes.map(artistOf).filter(Boolean))].slice(0,2);
 for(const a of arts){cached('mix:'+a,12*3600e3,()=>ytSearch(a,{max:12})).then(x=>{if(tok===RT)sec(m,'Parce que tu aimes '+esc(a),x)}).catch(()=>{})}
 cached('pod:yt',12*3600e3,()=>ytSearch('podcast français',{pod:1,max:10})).then(x=>{if(tok===RT)sec(m,'Podcasts en vidéo',x)}).catch(()=>{});
}
const GENRES=[['Afrobeats','afrobeats','#e8590c'],['Coupé-décalé','coupé décalé','#d6336c'],['Rap ivoirien','rap ivoirien','#364fc7'],['Rap français','rap français','#1c7ed6'],['Amapiano','amapiano','#0ca678'],['Zouk','zouk','#f08c00'],['R&B','r&b','#862e9c'],['Pop','pop hits','#e03131'],['Reggae & Dancehall','reggae dancehall','#2f9e44'],['Gospel','gospel louange','#5f3dc4'],['Jazz','jazz','#495057'],['Électro','electro house','#1098ad'],['Rock','rock','#a61e4d'],['Variété française','chanson française','#3b5bdb']];
function explore(){$('#main').innerHTML=`<h1>Explorer</h1><p class="sub">Choisis un genre pour lancer une sélection.</p><div class="tiles">${GENRES.map(([n,q,c])=>`<button class="tile" data-genre="${esc(q)}" style="background:linear-gradient(135deg,${c},${c}bb)"><span>${esc(n)}</span></button>`).join('')}</div>`}
async function pod(){
 const tok=RT,m=$('#main');m.innerHTML='<h1>Podcasts</h1><p class="sub">Émissions audio et vidéo, lues en direct.</p>';
 const jobs=[['Émissions à suivre',F.pods('actualités'),1],['Culture & société',F.pods('culture société'),1],['Humour',F.pods('humour'),1]];
 if(KEY())jobs.unshift(['Podcasts en vidéo (YouTube)',cached('pod:yt',12*3600e3,()=>ytSearch('podcast français',{pod:1,max:12})),0]);
 for(const [n,p,sq] of jobs)p.then(x=>{if(tok===RT)sec(m,n,sq?x.slice(0,14):x,{sq})}).catch(()=>{})
}
async function radio(){
 const tok=RT,m=$('#main');m.innerHTML='<h1>Radios</h1><p class="sub">En direct, partout dans le monde.</p>';
 F.radioCC().then(x=>{if(tok===RT)sec(m,'Radios · '+REG[DB.region],x.slice(0,14),{sq:1})}).catch(()=>{});
 F.radioTop().then(x=>{if(tok===RT)sec(m,'Les plus écoutées',x.slice(0,14),{sq:1})}).catch(()=>{});
}
const CATS=[['all','Tout'],['tracks','Titres'],['clips','Clips'],['video','Vidéos'],['pod','Podcasts'],['radio','Radios']];
function searchView(){V.cat=V.cat||'all';$('#main').innerHTML=`<h1>Recherche</h1><div class="chips">${CATS.map(([c,n])=>`<button class="chip${V.cat===c?' on':''}" data-cat="${c}">${n}</button>`).join('')}</div><div id="res"></div>`;if($('#q').value!==(V.q||''))$('#q').value=V.q||'';runSearch()}
/* recherche dans ta bibliothèque (likes, playlists, téléchargés), sans tenir compte des accents */
function libMatch(q){const toks=nrm(q).split(' ').filter(Boolean);if(!toks.length)return[];const seen=new Set(),all=[...DB.likes,...DB.pl.flatMap(p=>p.tracks),...(window.dlTracks?window.dlTracks():[])];
 return all.filter(t=>{const k=key(t);if(!k||seen.has(k))return false;seen.add(k);const h=nrm(t.title+' '+t.by);return toks.every(w=>h.includes(w))})}
async function runSearch(){
 const q0=(V.q||'').trim(),q=strip(q0),el=$('#res'),tok=RT;if(!q){el.innerHTML='<p class="msg">Cherche un artiste, un titre, un clip, une vidéo, une émission ou une radio.</p>';return}
 el.innerHTML='<p class="msg">Recherche en direct…</p>';const c=V.cat,J=[],k=!!KEY();
 const add=(name,p,lim,o)=>J.push(p.then(items=>({name,items,lim,o}),e=>({name,items:[],err:e})));
 const ys=(o,ttl=3*3600e3)=>cached(`s3:${JSON.stringify(o)}:${nrm(q)}`,ttl,()=>ytSearch(q,o));
 const lib=libMatch(q),libS=()=>{if(lib.length)add('Dans ta bibliothèque',Promise.resolve(lib),5,{list:1,one:1})};
 if(c==='all'){libS();if(k){const P=ys({});add('Meilleurs titres',P,6,{list:1,one:1});add('Clips officiels',P.then(x=>x.filter(t=>t.clip).slice(0,8)).catch(()=>[]),0,{clip:1})}add(k?'Titres complets libres':'Titres libres',F.audius(q),k?4:8,{list:1,one:1});if(!k)add('Extraits',F.itunes(q),5,{list:1,one:1});add('Podcasts',F.pods(q),6,{list:1,one:1});add('Radios',F.radio(q),5,{list:1,one:1})}
 if(c==='tracks'){libS();if(k)add('YouTube',ys({}),0,{list:1,one:1});add('Audius',F.audius(q),0,{list:1,one:1});add('Internet Archive',F.archive(q),8,{list:1,one:1});add('Jamendo',F.jamendo(q),0,{list:1,one:1});if(!k)add('Extraits iTunes',F.itunes(q),0,{list:1,one:1})}
 if(c==='clips'){if(k)add('Clips officiels',ys({clip:1}),0,{clip:1});else add('Clips',F.clips(q),0,{clip:1})}
 if(c==='video'){if(k)add('Vidéos',ys({video:1}),0,{})}
 if(c==='pod'){if(k)add('Podcasts en vidéo',ys({pod:1}),0,{list:1,one:1});add('Annuaire de podcasts',F.pods(q),0,{list:1,one:1})}
 if(c==='radio')add('Radios',F.radio(q),0,{list:1,one:1});
 const R=await Promise.all(J);if(tok!==RT)return;el.innerHTML='';
 R.forEach(r=>{if(r.err){el.insertAdjacentHTML('beforeend',`<h2>${r.name}</h2>${errBox(r.err)}`);return}const it=r.lim?r.items.slice(0,r.lim):r.items;if(it.length)sec(el,r.name,it,r.o)});
 if(!el.children.length)el.innerHTML='<p class="msg">Aucun résultat.</p>';
 if(!k&&(c==='all'||c==='tracks'||c==='video'))el.insertAdjacentHTML('beforeend','<div class="note">Pour les titres complets, les clips et les vidéos, ajoute ta clé YouTube dans Réglages.</div>');
}
const coll=()=>V.id==='likes'?{name:'Titres likés',tracks:DB.likes}:DB.pl.find(p=>p.id===V.id);
const coverTrack=t=>t&&(t.yt&&!t.vid?t.cov:t.img);
function collView(){
 const c=coll();if(!c){go('home',{},false);return}const l=reg(c.tracks),cv=coverTrack(c.tracks[0]);
 $('#main').innerHTML=`<div class="head">${backBtn}${cv?`<img src="${esc(cv)}" alt="">`:`<div class="ph">${ic(V.id==='likes'?'heart':'note','',54)}</div>`}<div><span class="s">Playlist</span><h1>${esc(c.name)}</h1><span class="s">${c.tracks.length} titre(s)</span>
 <div class="acts"><button class="go" data-act="playall" data-l="${l}">Lecture</button><button class="sec" data-act="shuffleall" data-l="${l}">Aléatoire</button>${V.id!=='likes'?'<button class="sec" data-act="rename">Renommer</button><button class="sec" data-act="delpl">Supprimer</button>':''}</div></div></div>
 <div class="list one">${c.tracks.length?c.tracks.map((t,i)=>row(l,i,t,{rm:1})).join(''):'<p class="msg">Vide pour l\'instant. Clique sur + à côté d\'un titre pour l\'ajouter ici.</p>'}</div>`;
}
async function showView(){
 const s=V.show,tok=RT;$('#main').innerHTML=`<div class="head">${backBtn}<img src="${esc(s.img||'')}" alt=""><div><span class="s">Podcast</span><h1>${esc(s.title)}</h1><span class="s">${esc(s.by)}</span></div></div><div id="eps"><p class="msg">Chargement des épisodes…</p></div>`;
 try{let eps=[];
  if(s.cid){try{const j=await G(`https://itunes.apple.com/lookup?id=${s.cid}&entity=podcastEpisode&limit=40`);eps=j.results.filter(r=>r.episodeUrl).map(r=>T({title:r.trackName,by:s.title,img:r.artworkUrl600||s.img,url:r.episodeUrl,ep:1,video:r.episodeContentType==='video',dur:Math.round((r.trackTimeMillis||0)/1000)||undefined}))}catch(e){}}
  if(!eps.length&&s.feed){const x=new DOMParser().parseFromString(await G(s.feed,true),'text/xml');eps=[...x.querySelectorAll('item')].slice(0,40).map(i=>{const e=i.querySelector('enclosure');return e&&T({title:i.querySelector('title')?.textContent,by:s.title,img:s.img,url:e.getAttribute('url'),ep:1,video:(e.getAttribute('type')||'').startsWith('video')})}).filter(Boolean)}
  if(tok!==RT)return;const l=reg(eps);$('#eps').innerHTML=`<div class="list one">${eps.map((t,i)=>row(l,i,t)).join('')||'<p class="msg">Aucun épisode.</p>'}</div>`}catch(e){if(tok===RT)$('#eps').innerHTML='<p class="msg">Flux du podcast indisponible.</p>'}
}
function lib(){
 const m=$('#main');m.innerHTML='<h1>Bibliothèque</h1><div class="acts"><button class="go" id="lnew">Nouvelle playlist</button><button class="sec" data-v="dl">Téléchargés</button></div><div class="list one" id="ll"></div>';
 const r=(id,n,c,i)=>`<div class="row" data-go="coll" data-id="${id}"><div class="rk" style="width:42px;color:var(--ac)">${ic(i,'',22)}</div><div class="tx"><span class="t">${esc(n)}</span><span class="s">${c} titre(s)</span></div></div>`;
 $('#ll').innerHTML=r('likes','Titres likés',DB.likes.length,'heart')+DB.pl.map(p=>r(p.id,p.name,p.tracks.length,'list')).join('');
 $('#lnew').onclick=()=>newPl().then(()=>render());
}
Object.assign(VIEWS,{home,explore,pod,radio,lib,search:searchView,coll:collView,show:showView});
/* ---------- Dialogues / menu ---------- */
function ask(title,val=''){return new Promise(res=>{$('#askt').textContent=title;$('#aski').value=val;const d=$('#ask');d.onclose=()=>res(d.returnValue==='ok'?$('#aski').value.trim():null);d.showModal();$('#aski').focus()})}
function menu(x,y,items){const m=$('#menu');m.innerHTML='';items.forEach(([n,f])=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{m.hidden=true;f()};m.appendChild(b)});m.hidden=false;m.style.left=Math.max(8,Math.min(x,innerWidth-230))+'px';m.style.top=Math.max(8,Math.min(y,innerHeight-30-items.length*36))+'px'}
document.addEventListener('click',e=>{if(!e.target.closest('#menu')&&!e.target.closest('[data-act=add]')&&!e.target.closest('#nvadd'))$('#menu').hidden=true});
async function newPl(first){const n=await ask('Nom de la playlist','Ma playlist');if(!n)return null;const p={id:'p'+Date.now(),name:n,tracks:first?[slim(first)]:[]};DB.pl.push(p);save();sidebar();return p}
function addMenu(t,x,y){menu(x,y,[...DB.pl.map(p=>[p.name,()=>{if(!p.tracks.some(z=>key(z)===key(t))){p.tracks.push(slim(t));save();sidebar();toast('Ajouté à '+p.name)}}]),['Nouvelle playlist…',()=>newPl(t)]])}
$('#newpl').onclick=()=>newPl();
/* ---------- Événements ---------- */
document.addEventListener('click',async e=>{
 const gn=e.target.closest('[data-genre]');if(gn){$('#q').value=gn.dataset.genre;go('search',{q:gn.dataset.genre,cat:'tracks'});return}
 const g=e.target.closest('[data-go]');if(g){go(g.dataset.go,{id:g.dataset.id});return}
 const v=e.target.closest('[data-v]');if(v){go(v.dataset.v);return}
 const ch=e.target.closest('[data-cat]');if(ch){V.cat=ch.dataset.cat;searchView();return}
 const a=e.target.closest('[data-act]');if(!a)return;e.preventDefault();e.stopPropagation();
 const L=LISTS[a.dataset.l],i=+a.dataset.i,t=L&&L[i],act=a.dataset.act;
 if(ACTS[act]){ACTS[act](t,a,L,i);return}
 if(act==='cfg')openCfg();
 if(act==='play'){if(!t)return;if(t.feed)go('show',{show:t});else playList(L,i)}
 if(act==='playall'&&L&&L.length)playList(L,0);
 if(act==='shuffleall'&&L&&L.length){shuf=true;$('#shuf').classList.add('on');playList(L,Math.floor(Math.random()*L.length))}
 if(act==='like'&&t){toggleLike(t);a.classList.toggle('liked',isLiked(t));sidebar()}
 if(act==='add'&&t){const r=a.getBoundingClientRect();addMenu(t,r.left-190,r.bottom)}
 if(act==='rm'){coll().tracks.splice(i,1);save();render()}
 if(act==='rename'){const c=coll(),n=await ask('Renommer la playlist',c.name);if(n){c.name=n;save();render()}}
 if(act==='delpl'){DB.pl=DB.pl.filter(p=>p.id!==V.id);save();go('home',{},false)}
},true);
ACTS.back=()=>goBack();
let qtm;const fireQ=()=>{const q=$('#q').value;if(V.name==='search'){V.q=q;runSearch()}else if(q.trim().length>1)go('search',{q,cat:'all'})};
$('#q').oninput=()=>{clearTimeout(qtm);qtm=setTimeout(fireQ,900)};
$('#q').onkeydown=e=>{if(e.key==='Escape')e.target.blur();if(e.key==='Enter'){clearTimeout(qtm);fireQ()}};
function openCfg(){const f=FD();$('#kyt').value=DB.kyt;$('#kja').value=DB.kja;$('#reg').value=DB.region;$('#fdm').value=f.mode;$('#fdl').value=f.len;$('#fdlv').textContent=f.len+' s';cfgLoad();$('#dg').showModal();if(document.activeElement&&document.activeElement.blur)document.activeElement.blur()}
$('#cfg').onclick=openCfg;$('#fdl').oninput=e=>{$('#fdlv').textContent=e.target.value+' s'};
$('#dg').onclose=()=>{const ch=DB.kyt!==$('#kyt').value.trim()||DB.region!==$('#reg').value;DB.kyt=$('#kyt').value.trim();DB.kja=$('#kja').value.trim();DB.region=$('#reg').value;DB.fade={mode:$('#fdm').value,len:+$('#fdl').value};if(ch)DB.cache={};save();render()};
function toggleLike(t){const k=key(t);if(isLiked(t))DB.likes=DB.likes.filter(x=>key(x)!==k);else DB.likes.unshift(slim(t));save();heartUI()}
function heartUI(){const l=!!cur&&isLiked(cur);['#bheart','#nvheart'].forEach(s=>$(s).classList.toggle('liked',l))}
$('#bheart').onclick=$('#nvheart').onclick=()=>{if(cur){toggleLike(cur);sidebar()}};
$('#nvadd').onclick=e=>{if(cur){const r=e.currentTarget.getBoundingClientRect();addMenu(cur,r.left,r.bottom)}};
/* ---------- Lecteur : 2 lecteurs YouTube (enchaîné), fondus, mode pochette ---------- */
const FD=()=>Object.assign({mode:'fade',len:4},DB.fade||{});
let ccKey='',YP=[null,null],yR=[false,false],ya=0,yt=null,ytReady=false,XF=null,xfBlock=null,gain=[1,1],gainV=1,pipYT=null,ytSkips=0,ytCbs=[],ytLoading=false,lastG=[-1,-1,-1];
const AY=()=>pipYT||yt;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function applyVol(){const m=+$('#vol').value;YP.forEach((p,k)=>{if(p&&yR[k])try{p.setVolume(Math.round(m*clamp(gain[k])))}catch(e){}});if(pipYT){try{pipYT.setVolume(m)}catch(e){}}vid.volume=clamp(m/100*gainV)}
function posDur(){if(!cur)return[0,0];if(cur.yt){const p=AY();try{const vd=p.getVideoData&&p.getVideoData();if(vd&&vd.video_id&&vd.video_id!==cur.yt)return[0,0];return[p.getCurrentTime()||0,p.getDuration()||0]}catch(e){return[0,0]}}return[vid.currentTime||0,isFinite(vid.duration)?vid.duration:0]}
function isPlaying(){if(!cur)return false;if(cur.yt){const p=AY();try{return!!p&&p.getPlayerState()===1}catch(e){return false}}return!vid.paused}
const coverOf=t=>t?(t.yt&&!t.vid?(t.cov||''):(t.img||t.cov||'')):'';
const save2=()=>saveSoon();
function rec(t){if(t.live||t.feed)return;const P=DB.plays||(DB.plays=[]);if(P[0]&&P[0].k===key(t))return;P.unshift({k:key(t),by:t.by,title:t.title,ts:Date.now()});if(P.length>300)P.length=300;save2()}
function setCovers(t){const u=coverOf(t),ph=!u;
 $('#capimg').innerHTML=u?`<img src="${esc(u)}" alt="" style="width:100%;height:100%;border-radius:6px;object-fit:cover" onerror="this.remove()">`:ic('note','',20);
 const np=$('#npimg');np.src=u||'mark.png';np.classList.toggle('nocov',ph);
 const nc=$('#nvcover'),tf=!u&&t&&t.yt&&!t.vid&&t.img;nc.src=u?artSz(u,3000):(tf||'mark.png');nc.classList.toggle('nocov',ph&&!tf);nc.classList.toggle('thumb',!!tf);if(window.onCover)window.onCover(t,u||tf||'');
 $('#nvbg').style.backgroundImage=u?`url(${JSON.stringify(u)})`:'none';
 if('mediaSession'in navigator){try{navigator.mediaSession.metadata=new MediaMetadata({title:t.title||'',artist:t.by||'',artwork:u?[{src:u}]:[]})}catch(e){}}
 if(t.yt&&!t.cov&&!t.vid)findPoster(t).then(c=>{if(c){t.cov=c;if(cur===t)setCovers(t)}}).catch(()=>{});
 if(window.pipRefresh)window.pipRefresh()}
function applyStage(){
 const t=cur,sb=$('#stagebox');
 if(!t){$('#npimg').style.display='none';vid.style.display='none';$('#ytw').style.display='none';$('#stph').style.display='grid';document.body.classList.remove('vis');return}
 const isY=!!t.yt,isV=!isY&&!!t.video,audio=vmode==='audio',cover=(!isY&&!isV)||audio;
 $('#stph').style.display='none';$('#npimg').style.display=cover?'block':'none';vid.style.display=isV?'block':'none';$('#ytw').style.display=isY?'block':'none';
 document.body.classList.toggle('vis',(isY||isV)&&!audio);sb.classList.toggle('sq',cover);
 if(nowOpen)layoutNow()}
function uiCur(t){
 $('#capt').innerHTML=`${esc(t.title)}<small>${esc(t.by)}${Q.mix?' · Mix '+esc(Q.mix.name):''}</small>`;$('#capt').title=t.title+' — '+t.by;
 setCovers(t);heartUI();updYT();
 document.querySelectorAll('.row').forEach(r=>{const L=LISTS[r.dataset.l],x=L&&L[+r.dataset.i];r.classList.toggle('on',!!x&&key(x)===key(t))});
 fillNow();applyStage();ccUI();
 if(vmode==='video'&&(t.yt||t.video)&&!nowOpen)openNow();
 if(window.mixTick)window.mixTick()}
function updYT(){const u=cur&&cur.yt?ytLink(cur):'';['#bytl','#nytl'].forEach(s=>{const a=$(s);a.classList.toggle('show',!!u);if(u)a.href=u})}
/* ----- lecture ----- */
function stopAll(){try{vid.pause()}catch(e){}YP.forEach(p=>{try{p&&p.pauseVideo()}catch(e){}});if(pipYT){try{pipYT.pauseVideo()}catch(e){}}}
async function playList(list,i,o={}){Q={list,i,mix:o.mix||null,pre:null};const t=list[i];vmode=o.mode||((t&&t.vid)||VIDCTX()?'video':'audio');await playCur()}
async function playCur(){
 const t=Q.list[Q.i];if(!t)return;stopAll();abortXF();cur=t;xfBlock=null;Q.pre=null;
 const f0=(FD().mode==='off'||t.live)?1:0;gain=[f0,f0];gainV=f0;lastG=[-1,-1,-1];
 ccKey='';uiCur(t);rec(t);
 if(t.yt){
  if(pipYT){gain=[1,1];applyVol();try{pipYT.loadVideoById(t.yt)}catch(e){}return}
  loadYT(()=>{yt=YP[ya];ytReady=true;applyVol();yt.loadVideoById(t.yt)});return}
 try{
  if(t.dl&&!t.url)t.url=await window.dlUrl(t.dl);
  if(t.arc&&!t.url){const m=await G(`https://archive.org/metadata/${t.arc}`),f=(m.files||[]).find(f=>/\.mp3$/i.test(f.name))||(m.files||[]).find(f=>/\.(ogg|m4a)$/i.test(f.name));if(!f)throw 0;t.url=`https://archive.org/download/${t.arc}/${E(f.name)}`}
  if(cur!==t)return;t._rpP=null;prepEl(t.url);applyVol();vid.src=t.url;vid.playbackRate=AU().rate||1;resumeCtx();await vid.play();
 }catch(e){if(cur!==t)return;if(vid.crossOrigin||t._rpP){try{if(await retryPlain(t))return}catch(x){}}if(cur===t)$('#capt').innerHTML=`Lecture impossible<small>${esc(t.title)}</small>`}
}
function nextIdx(d){const L=Q.list.length;if(!L)return-1;let n=Q.i+d;
 if(shuf&&d>0&&L>1){if(Q.pre==null||Q.pre===Q.i||Q.pre>=L){do Q.pre=Math.floor(Math.random()*L);while(Q.pre===Q.i)}return Q.pre}
 if(n>=L){if(rep===1)n=0;else return-1}if(n<0)n=0;return n}
function next(d=1){const n=nextIdx(d);if(n<0)return;Q.i=n;Q.pre=null;playCur()}
const ended=()=>rep===2?playCur():next(1);
/* ----- sous-titres YouTube ----- */
const CC=()=>Object.assign({on:false,lang:'auto'},DB.cc||{});
function ccApply(p,tries=0){p=p||AY();if(!p||!cur||!cur.yt)return;const c=CC();
 try{if(!c.on){p.unloadModule&&p.unloadModule('captions');return}
  p.loadModule('captions');
  if(c.lang!=='auto'){const tl=(p.getOption&&p.getOption('captions','tracklist'))||[];
   if(!tl.length&&tries<4){setTimeout(()=>ccApply(p,tries+1),700);return}
   p.setOption('captions','track',tl.some(x=>x.languageCode===c.lang)?{languageCode:c.lang}:{translationLanguage:c.lang})}}catch(e){}}
function ccUI(){const c=CC();document.querySelectorAll('#nvcc').forEach(b=>{b.classList.toggle('on',c.on);b.style.display=cur&&cur.yt?'':'none'})}
function toggleCC(){const c=CC();DB.cc={on:!c.on,lang:c.lang};save();ccUI();ccApply();
 if(DB.cc.on){if(vmode==='audio'&&cur&&cur.yt){vmode='video';applyStage();layoutNow()}toast('Sous-titres activés (si la vidéo en propose)')}else toast('Sous-titres désactivés')}
/* ----- YouTube : 2 lecteurs pour pouvoir enchaîner deux titres ----- */
function makeYT(){const pv={playsinline:1,rel:0,modestbranding:1,autoplay:1,enablejsapi:1};{const c=CC();if(c.on){pv.cc_load_policy=1;if(c.lang!=='auto'){pv.cc_lang_pref=c.lang;pv.hl=c.lang}}}if(/^https?:/.test(location.origin))pv.origin=location.origin;
 ['yt','yt2'].forEach((id,k)=>{YP[k]=new YT.Player(id,{width:'100%',height:'100%',playerVars:pv,events:{
  onReady:()=>{yR[k]=true;try{YP[k].setVolume(0)}catch(e){}if(k===ya){yt=YP[k];ytReady=true;ytCbs.splice(0).forEach(f=>f())}},
  onError:yerr(k),onStateChange:ystate(k)}})});yt=YP[ya]}
const ystate=k=>e=>{if(pipYT||YP[k]!==yt)return;if(cur&&cur.yt){if(e.data===0&&XF)return;setPlayIcon(e.data===1);if(e.data===1){ytSkips=0;if(ccKey!==cur.yt){ccKey=cur.yt;ccApply();const r=AU().rate||1;if(r!==1)try{AY().setPlaybackRate(r)}catch(x){}}}if(e.data===0)ended()}};
const yerr=k=>e=>{const c=e.data;
 if(XF&&!XF.swapped&&YP[k]===XF.deck){abortXF();xfBlock=cur;return}
 if(!pipYT&&YP[k]!==yt)return;if(!cur)return;
 if([100,101,150].includes(c)&&ytSkips<5){ytSkips++;$('#capt').innerHTML=`Non diffusable ici : titre suivant<small>${esc(cur.title)}</small>`;setTimeout(()=>next(1),900)}
 else $('#capt').innerHTML=`Erreur YouTube (${c})<small>${esc(cur.title)} · <a href="${ytLink(cur)}" target="_blank" rel="noopener noreferrer" style="color:var(--ac)">Ouvrir sur YouTube</a></small>`};
function loadYT(cb){
 if(yR[ya])return cb();ytCbs=[cb];
 if(window.YT&&YT.Player){if(!YP[0])makeYT();return}
 if(ytLoading)return;ytLoading=true;window.onYouTubeIframeAPIReady=makeYT;
 const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';
 s.onerror=()=>{ytLoading=false;$('#capt').innerHTML='Connexion à YouTube impossible<small>Vérifie ta connexion internet</small>'};document.head.appendChild(s)}
/* ----- fondus et enchaîné ----- */
function setG(g){g=clamp(g);if(cur.yt){if(Math.abs(g-lastG[ya])<.02)return;gain[ya]=g;lastG[ya]=g}else{if(Math.abs(g-lastG[2])<.02)return;gainV=g;lastG[2]=g}applyVol()}
function canCross(){const ni=nextIdx(1),n=ni>=0&&Q.list[ni];return!!n&&!!n.yt&&!!cur.yt&&yR[0]&&yR[1]&&!pipYT}
function startCross(len){const ni=nextIdx(1),n=Q.list[ni],k=1-ya,o=YP[k];
 XF={i:ni,t:n,deck:o,k,t0:performance.now(),len,swapped:false,stall:0};gain[k]=0;lastG[k]=0;applyVol();
 try{o.loadVideoById(n.yt)}catch(e){XF=null;xfBlock=cur}}
function swapNow(){XF.swapped=true;ya=XF.k;yt=YP[ya];ytReady=yR[ya];Q.i=XF.i;Q.pre=null;cur=XF.t;ytSkips=0;ccKey='';uiCur(cur);rec(cur);setPlayIcon(true);setTimeout(()=>ccApply(),600)}
function finishXF(force){if(!XF)return;if(!XF.swapped)swapNow();try{YP[1-XF.k].stopVideo()}catch(e){}gain=[1,1];lastG=[-1,-1,-1];XF=null;applyVol()}
function abortXF(){if(!XF)return;const x=XF;XF=null;try{(x.swapped?YP[1-x.k]:x.deck).stopVideo()}catch(e){}gain=[1,1];lastG=[-1,-1,-1];applyVol();if(!x.swapped){try{if(yt&&yt.getPlayerState()===0)ended()}catch(e){}}}
function xfStep(){
 let p=Math.min(1,(performance.now()-XF.t0)/(XF.len*1000));
 if(!XF.swapped){let st=-1;try{st=XF.deck.getPlayerState()}catch(e){}
  if(st!==1&&p>=.45){XF.stall++;if(XF.stall>70){const c=cur;abortXF();xfBlock=c;return}XF.t0=performance.now()-.44*XF.len*1000;p=.44}}
 gain[XF.k]=Math.sin(p*Math.PI/2);gain[1-XF.k]=Math.cos(p*Math.PI/2);applyVol();
 if(p>=.5&&!XF.swapped)swapNow();
 if(p>=1)finishXF()}
function engine(){
 if(!cur||pipYT&&cur.yt)return;
 if(XF){xfStep();return}
 const f=FD(),mix=Q.mix,mode=mix?'cross':f.mode;
 if(cur.live)return;
 if(mode==='off'){if((cur.yt?gain[ya]:gainV)<1)setG(1);return}
 const[c,d]=posDur(),len=mix?(mix.len||8):f.len,fi=Math.min(len,mix?3:f.len);let g=1;
 if(c<fi)g=Math.min(g,c/fi);
 if(mix&&d>100&&xfBlock!==cur&&!XF&&canCross()&&isPlaying()){
  if(cur._mixAt==null||cur._mixFor!==d){cur._mixFor=d;const hi=Math.max(95,Math.min(d-len-2,200));cur._mixAt=90+Math.random()*(hi-90)}
  if(c>=cur._mixAt){startCross(len);return}}
 if(d>0&&d-c<len){
  if(mode==='cross'&&xfBlock!==cur&&canCross()&&isPlaying()&&(!mix||c>=90||d<=100)){startCross(len);return}
  g=Math.min(g,(d-c)/len)}
 setG(g)}
setInterval(engine,120);
/* ----- commandes ----- */
const setPlayIcon=p=>{const n=p?'pause':'play';$('#play').innerHTML=ic(n,'f',26);$('#mplay').innerHTML=ic(n,'f',24);$('#nplay').innerHTML=ic(n,'f',38)};
function togglePlay(){if(!cur)return;if(XF)finishXF();if(cur.yt){const p=AY();if(!p)return;try{p.getPlayerState()===1?p.pauseVideo():p.playVideo()}catch(e){}}else vid.paused?vid.play():vid.pause()}
$('#play').onclick=$('#mplay').onclick=$('#nplay').onclick=togglePlay;
$('#nx').onclick=$('#mnext').onclick=$('#nnx').onclick=()=>{if(XF)finishXF();next(1)};
$('#pv').onclick=$('#npv').onclick=()=>{if(XF)finishXF();if(cur&&posDur()[0]>4){const p=AY();if(cur.yt)try{p.seekTo(0,true)}catch(e){}else vid.currentTime=0}else next(-1)};
$('#shuf').onclick=e=>{shuf=!shuf;Q.pre=null;e.currentTarget.classList.toggle('on',shuf)};
$('#rep').onclick=e=>{rep=(rep+1)%3;e.currentTarget.classList.toggle('on',rep>0);e.currentTarget.innerHTML=ic('repeat','',17)+(rep===2?'<b style="position:absolute;font-size:8px;margin-top:1px">1</b>':'')};
function bindVid(){vid.onplay=()=>{if(cur&&!cur.yt)setPlayIcon(true)};vid.onpause=()=>{if(cur&&!cur.yt)setPlayIcon(false)};vid.onended=()=>{if(cur&&!cur.yt)ended()};vid.onerror=vidErr}
function vidErr(){if(!cur||cur.yt)return;if(vid.crossOrigin){retryPlain(cur).catch(()=>{});return}$('#capt').innerHTML=`Lecture impossible<small>${esc(cur.title)}</small>`}
bindVid();
let seeking=false;
function seekTo(p){if(!cur||cur.live)return;if(cur.yt){const y=AY();try{y.seekTo(p*y.getDuration(),true)}catch(x){}}else if(isFinite(vid.duration))vid.currentTime=p*vid.duration}
function paintSeek(p,d){['#sk','#nsk'].forEach(k=>{$(k).value=p;$(k).style.setProperty('--p',p+'%')});if(d){const t=fmt(p/100*d);$('#c').textContent=$('#nc').textContent=t}}
['#sk','#nsk'].forEach(k=>{const el=$(k);
 el.addEventListener('pointerdown',()=>{seeking=true});
 el.addEventListener('input',e=>{seeking=true;paintSeek(+e.target.value,posDur()[1])});
 el.addEventListener('change',e=>{seekTo(+e.target.value/100);setTimeout(()=>{seeking=false;e.target.blur()},350)});
 el.addEventListener('pointerup',()=>setTimeout(()=>{seeking=false},400));
 el.addEventListener('pointercancel',()=>{seeking=false})});
$('#vol').oninput=e=>{applyVol();e.target.style.setProperty('--p',e.target.value+'%')};$('#vol').style.setProperty('--p','80%');vid.volume=.8;
function tickBar(){const[c,d]=posDur(),dt=d?fmt(d):(cur&&cur.live?'direct':'0:00');$('#d').textContent=$('#nd').textContent=dt;
 if(!seeking){$('#c').textContent=$('#nc').textContent=fmt(c);const p=d?Math.min(100,c/d*100):0;['#sk','#nsk'].forEach(k=>{$(k).value=p;$(k).style.setProperty('--p',p+'%')})}
 if(!pipYT&&cur&&!cur.yt)setPlayIcon(!vid.paused)}
setInterval(tickBar,250);
if('mediaSession'in navigator){const ms=(a,f)=>{try{navigator.mediaSession.setActionHandler(a,f)}catch(e){}};ms('nexttrack',()=>next(1));ms('previoustrack',()=>next(-1));ms('play',togglePlay);ms('pause',togglePlay)}
const inField=()=>/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!inField()){e.preventDefault();togglePlay()}if(e.key==='Escape'&&nowOpen)closeNow()});
document.addEventListener('keyup',e=>{if(e.code==='Space'&&!inField())e.preventDefault()});
/* ---------- Vue « En lecture » plein écran ---------- */
function openNow(){if(!cur)return;nowOpen=true;$('#nowv').hidden=false;if(!nowPush){nowPush=true;try{history.pushState({now:1},'')}catch(e){}}fillNow();layoutNow()}
function closeNow(pop){nowOpen=false;$('#nowv').hidden=true;$('#stagebox').classList.remove('big');$('#well').classList.remove('big');if(nowPush){nowPush=false;if(!pop){ignorePop++;history.back()}}}
function fillNow(){if(!cur)return;$('#nvt').textContent=cur.title;$('#nvt').title=cur.title;const nvs=cur.by+(cur.views>0?' · '+fmtN(cur.views)+' écoutes':'');$('#nva').textContent=nvs;$('#nva').title=nvs;
 $('#vseg').style.display=(cur.yt||cur.video)?'inline-flex':'none';
 const l=reg(Q.list);$('#nvq').innerHTML=Q.list.slice(Q.i+1,Q.i+9).map((t,i)=>row(l,Q.i+1+i,t)).join('')||'<p class="msg">Rien d\'autre dans la file.</p>';
 if(nowOpen)layoutNow()}
function layoutNow(){
 const sb=$('#stagebox'),t=cur,vv=!!t&&(t.yt||t.video),big=vv&&vmode==='video'&&!pipYT;
 document.querySelectorAll('#vseg button').forEach(b=>b.classList.toggle('on',b.dataset.vm===vmode));
 sb.classList.toggle('big',big);$('#well').classList.toggle('big',big);$('#nvcover').style.display=big?'none':'block';
 requestAnimationFrame(()=>{const sp=$('#nvspace');sp.style.height=big?(sb.getBoundingClientRect().bottom+8)+'px':'0px'})}
$('#vseg').onclick=e=>{const b=e.target.closest('[data-vm]');if(b){vmode=b.dataset.vm;applyStage()}};
$('#capimg').onclick=$('#capt').onclick=openNow;$('#nvcc').onclick=toggleCC;$('#nvclose').onclick=()=>closeNow();addEventListener('resize',()=>{if(nowOpen)layoutNow()});
/* ---------- Réglages audio : égaliseur, balance, mono, normalisation, vitesse ----------
   WebAudio ne peut traiter que les titres lus par Stream'z (podcasts, radios, Audius, Jamendo, Archive, téléchargés).
   YouTube est lu dans son propre lecteur : son audio n'est pas accessible, donc ni égaliseur ni effets pour lui. */
const EQF=[32,64,125,250,500,1000,2000,4000,8000,16000];
const EQP={flat:[0,0,0,0,0,0,0,0,0,0],bass:[7,6,5,3,1,0,0,0,0,0],treble:[0,0,0,0,0,1,3,5,6,7],vocal:[-3,-2,-1,2,4,4,3,1,0,-1],rock:[5,4,2,-1,-2,-1,2,4,5,5],electro:[6,5,2,0,-2,1,0,3,5,6],acoustic:[4,4,3,1,2,2,3,3,3,2],hiphop:[6,5,2,3,-1,-1,2,0,2,3],classic:[0,0,0,0,0,0,-2,-3,-3,-4],loud:[6,4,0,0,-2,0,-1,0,4,2]};
const EQN={flat:'Normal',bass:'Basses renforcées',treble:'Aigus renforcés',vocal:'Voix',rock:'Rock',electro:'Électro',acoustic:'Acoustique',hiphop:'Hip-hop',classic:'Classique',loud:'Loudness',custom:'Personnalisé'};
const AU=()=>Object.assign({on:false,preset:'flat',bands:EQP.flat.slice(),pre:0,bass:0,bal:0,mono:false,norm:false,rate:1},DB.au||{});
const AXS={ctx:null,n:null,noCors:new Set()};
function buildGraph(){if(AXS.ctx)return true;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
 const ctx=new AC(),n={};n.pre=ctx.createGain();n.bass=ctx.createBiquadFilter();n.bass.type='lowshelf';n.bass.frequency.value=90;
 n.f=EQF.map((f,k)=>{const b=ctx.createBiquadFilter();b.type=k===0?'lowshelf':k===9?'highshelf':'peaking';b.frequency.value=f;b.Q.value=1.1;return b});
 n.comp=ctx.createDynamicsCompressor();n.mono=ctx.createGain();n.mono.channelCount=1;n.mono.channelCountMode='max';n.mono.channelInterpretation='speakers';
 n.pan=ctx.createStereoPanner();n.out=ctx.createGain();
 let p=n.pre;[n.bass,...n.f,n.comp,n.mono,n.pan,n.out].forEach(x=>{p.connect(x);p=x});p.connect(ctx.destination);
 AXS.ctx=ctx;AXS.n=n;applyAU();return true}
function applyAU(){if(!AXS.n)return;const a=AU(),n=AXS.n,t=AXS.ctx.currentTime,on=a.on,db=x=>on?x:0;
 n.f.forEach((f,k)=>f.gain.setTargetAtTime(db(+a.bands[k]||0),t,.03));n.bass.gain.setTargetAtTime(db(+a.bass||0),t,.03);
 n.pre.gain.setTargetAtTime(Math.pow(10,db(+a.pre||0)/20),t,.03);
 n.pan.pan.setTargetAtTime(clamp((+a.bal||0)/100,-1,1),t,.03);
 n.mono.channelCountMode=a.mono?'explicit':'max';
 const c=n.comp;if(a.norm){c.threshold.value=-30;c.knee.value=24;c.ratio.value=4;c.attack.value=.01;c.release.value=.25;n.out.gain.setTargetAtTime(1.35,t,.05)}else{c.threshold.value=0;c.knee.value=0;c.ratio.value=1;n.out.gain.setTargetAtTime(1,t,.05)}}
const resumeCtx=()=>{try{AXS.ctx&&AXS.ctx.state==='suspended'&&AXS.ctx.resume()}catch(e){}};
const hostOf=u=>{try{return new URL(u,location.href).host}catch(e){return u}};
function freshVid(){const o=vid,n=document.createElement(o.tagName.toLowerCase());
 [...o.attributes].forEach(a=>{if(!/^(src|crossorigin)$/i.test(a.name))n.setAttribute(a.name,a.value)});
 o.onplay=o.onpause=o.onended=o.onerror=null;try{o.pause();o.removeAttribute('src');o.load()}catch(e){}
 if(o._src){try{o._src.disconnect()}catch(e){}}
 o.replaceWith(n);vid=n;bindVid();return n}
/* choisit l'élément audio selon les réglages : avec traitement (CORS requis) ou lecture directe */
function prepEl(url){const a=AU(),h=hostOf(url),want=a.on&&!AXS.noCors.has(h)&&!/^(https?:)?\/\/(www\.)?youtube/.test(url||'');
 if(want&&buildGraph()){
  if(!vid.crossOrigin){if(vid.src)freshVid();vid.crossOrigin='anonymous'}
  if(!vid._src){try{vid._src=AXS.ctx.createMediaElementSource(vid);vid._src.connect(AXS.n.pre)}catch(e){freshVid();return}}
  applyAU();return}
 if(vid._src||vid.crossOrigin)freshVid()}
function retryPlain(t){if(t._rpP)return t._rpP;
 return t._rpP=(async()=>{if(cur!==t||!t.url)return false;AXS.noCors.add(hostOf(t.url));freshVid();applyVol();vid.src=t.url;vid.playbackRate=AU().rate||1;
  try{await vid.play();toast('Égaliseur indisponible pour cette source (le serveur refuse le traitement du son)');return true}catch(e){return false}})()}
function setRate(r){const a=AU();DB.au=Object.assign(a,{rate:r});try{vid.playbackRate=r}catch(e){}if(cur&&cur.yt){try{AY().setPlaybackRate(r)}catch(e){}}}
/* ----- interface des réglages audio ----- */
function cfgBuild(){
 $('#apre').innerHTML=Object.keys(EQN).map(k=>`<option value="${k}">${EQN[k]}</option>`).join('');
 $('#eqb').innerHTML=EQF.map((f,k)=>`<div><output id="eqo${k}"></output><input type="range" min="-12" max="12" step="1" data-k="${k}" aria-label="${f} Hz"><span>${f>=1000?f/1000+'k':f}</span></div>`).join('');
 const set=(o)=>{DB.au=Object.assign(AU(),o);applyAU();saveSoon()};
 $('#eqb').addEventListener('input',e=>{const k=e.target.dataset.k;if(k==null)return;const b=AU().bands.slice();b[+k]=+e.target.value;$('#eqo'+k).textContent=e.target.value;$('#apre').value='custom';set({bands:b,preset:'custom'})});
 $('#apre').onchange=e=>{const p=e.target.value;if(EQP[p]){set({preset:p,bands:EQP[p].slice()});cfgLoad()}};
 $('#apreg').oninput=e=>{$('#apreV').textContent=e.target.value+' dB';set({pre:+e.target.value})};
 $('#abass').oninput=e=>{$('#abassV').textContent=e.target.value+' dB';set({bass:+e.target.value})};
 $('#abal').oninput=e=>{const v=+e.target.value;$('#abalV').textContent=v===0?'centre':(v<0?'gauche ':'droite ')+Math.abs(v)+' %';set({bal:v})};
 $('#amono').onchange=e=>set({mono:e.target.checked});$('#anorm').onchange=e=>set({norm:e.target.checked});
 $('#aon').onchange=async e=>{set({on:e.target.checked});
  if(cur&&!cur.yt&&vid.src){const p=vid.currentTime,t=cur,was=!vid.paused;await playCur();try{vid.currentTime=p;if(!was)vid.pause()}catch(x){}}};
 $('#rate').onchange=e=>{setRate(+e.target.value);saveSoon()};
 $('#ccm').onchange=e=>{const v=e.target.value;DB.cc={on:v!=='off',lang:v==='off'?CC().lang:v};ccUI();ccApply();saveSoon()};
 $('#areset').onclick=()=>{const r=AU().rate;DB.au=Object.assign(AU(),{on:AU().on,preset:'flat',bands:EQP.flat.slice(),pre:0,bass:0,bal:0,mono:false,norm:false,rate:r});applyAU();cfgLoad();saveSoon()}}
function cfgLoad(){const a=AU(),c=CC();
 $('#aon').checked=a.on;$('#apre').value=EQN[a.preset]?a.preset:'custom';
 a.bands.forEach((v,k)=>{$('#eqb input[data-k="'+k+'"]').value=v;$('#eqo'+k).textContent=v});
 $('#apreg').value=a.pre;$('#apreV').textContent=a.pre+' dB';$('#abass').value=a.bass;$('#abassV').textContent=a.bass+' dB';
 $('#abal').value=a.bal;$('#abalV').textContent=a.bal===0?'centre':(a.bal<0?'gauche ':'droite ')+Math.abs(a.bal)+' %';
 $('#amono').checked=a.mono;$('#anorm').checked=a.norm;$('#rate').value=String(a.rate||1);$('#ccm').value=c.on?c.lang:'off'}
/* ---------- Démarrage ---------- */
async function start(){const d=await window.api.load();if(d)DB=Object.assign(DB,d);
 DB.cache=DB.cache||{};DB.art=DB.art||{};DB.chs=DB.chs||{};DB.plays=DB.plays||[];DB.aic=DB.aic||{};DB.fade=Object.assign({mode:'fade',len:4},DB.fade||{});DB.au=AU();DB.cc=CC();cfgBuild();DB.recent=DB.recent||[];if(window.v7Init)window.v7Init();
 if((DB.ver||0)<6){DB.cache={};const cl=t=>{if(t&&t.title&&t.yt)t.title=cleanTitle(t.title);return t};DB.likes.forEach(cl);DB.pl.forEach(p=>(p.tracks||[]).forEach(cl));DB.ver=6;save()}
 if(!d&&CFG.region)DB.region=CFG.region;vmode='audio';render();if(window.featuresInit)window.featuresInit()}
document.readyState==='loading'?addEventListener('DOMContentLoaded',start):start();
