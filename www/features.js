/* Stream'z - Playlists IA, Mixage, Vidéos, Téléchargés, Picture-in-picture */
(()=>{
const aKey=t=>nrm(artistOf(t));
const spread=list=>{const out=[],rest=[...list];let last='';while(rest.length){let i=rest.findIndex(t=>aKey(t)!==last);if(i<0)i=0;const t=rest.splice(i,1)[0];out.push(t);last=aKey(t)}return out};
/* Sélection intelligente : plusieurs recherches classées (abonnés + vues + pertinence), fusionnées en alternance,
   sans doublons, durée de vrai morceau, au plus N titres par artiste, sans deux fois le même artiste d'affilée. */
async function buildList(queries,o={}){
 const n=o.n||30,per=o.per||2,min=o.min??110,max=o.max??420,excl=o.excl||new Set(),notBy=o.notBy||new Set();
 const res=await Promise.all(queries.map(q=>{const[qq,opt]=Array.isArray(q)?q:[q,{}];return cached('b:'+JSON.stringify(opt)+qq,6*3600e3,()=>ytSearch(qq,{max:40,...opt})).catch(()=>[])}));
 const out=[],seen=new Set(),cnt={};
 for(let i=0;out.length<n&&i<60;i++)for(const r of res){const t=r[i];if(!t||out.length>=n)continue;const k=key(t),a=aKey(t);
  if(seen.has(k)||excl.has(k)||notBy.has(a)||t.dur<min||t.dur>max||(cnt[a]||0)>=per)continue;seen.add(k);cnt[a]=(cnt[a]||0)+1;out.push(t)}
 return spread(out)}
function profile(){const w=new Map();DB.likes.forEach(t=>{const a=artistOf(t);if(a)w.set(a,(w.get(a)||0)+3)});(DB.plays||[]).slice(0,200).forEach(p=>{const a=artistOf(p);if(a)w.set(a,(w.get(a)||0)+1)});
 const artists=[...w.entries()].sort((a,b)=>b[1]-a[1]).map(x=>x[0]);return{artists,known:new Set(artists.map(nrm))}}
const SEEDS={CI:['Magic System','Didi B','Fally Ipupa','Burna Boy','Josey','Aya Nakamura','Serge Beynaud','Tiken Jah Fakoly','Asake'],FR:['Ninho','Aya Nakamura','Gims','Jul','Dadju','Angèle','Stromae','Booba','Tayc'],def:['Burna Boy','Dua Lipa','The Weeknd','Drake','Rihanna','Bruno Mars','Wizkid','Billie Eilish','Ed Sheeran']};
/* ---------- Playlists IA ---------- */
const MOODS=[
 {id:'chill',name:'Chill & Détente',desc:'Sons doux et planants pour souffler',c:['#3b5bdb','#15aabf'],q:['chill vibes afro','rnb chill slow','acoustic chill hits']},
 {id:'gym',name:'Workout Boost',desc:'De l\'énergie pour tenir jusqu\'au bout',c:['#e03131','#f08c00'],q:['workout hits','gym motivation rap','afro workout']},
 {id:'party',name:'Soirée Afro',desc:'Afrobeats, amapiano et coupé-décalé',c:['#d6336c','#f08c00'],q:['afrobeats party hits','amapiano party','coupé décalé ambiance']},
 {id:'love',name:'Love Songs',desc:'Les plus belles chansons d\'amour',c:['#c2255c','#862e9c'],q:['love songs rnb','zouk love','chanson d\'amour française']},
 {id:'focus',name:'Focus',desc:'Pour se concentrer, sans distraction',c:['#495057','#1098ad'],q:['lofi beats study','piano relax instrumental','focus music']},
 {id:'road',name:'Road Trip',desc:'Les tubes à chanter sur la route',c:['#2f9e44','#1098ad'],q:['road trip hits','pop rock classics road trip','afro road trip']},
 {id:'y2k',name:'Nostalgie 2000s',desc:'Les tubes qui ont marqué les années 2000',c:['#5f3dc4','#d6336c'],q:['hits 2000s','rnb 2000s','tubes années 2000 français']},
 {id:'morning',name:'Réveil Énergie',desc:'Bonne humeur dès le matin',c:['#f08c00','#fab005'],q:['morning energy hits','feel good pop','happy afrobeats']},
 {id:'gospel',name:'Gospel & Louange',desc:'Louange et adoration',c:['#5f3dc4','#3b5bdb'],q:['gospel louange','worship african gospel','gospel hits']},
 {id:'rapfr',name:'Rap Français',desc:'Les titres rap les plus écoutés',c:['#1c7ed6','#364fc7'],q:['rap français hits','rap fr nouveauté','rap francais clip officiel']},
 {id:'night',name:'Nuit Calme',desc:'Pour finir la journée en douceur',c:['#364fc7','#212529'],q:['slow rnb night','piano calm songs','acoustic night songs']}
];
const MK=(id,name,desc,c,q)=>({id,name,desc,c,q});
const INTL=[
 MK('i_pop','Pop Internationale','Les tubes pop du monde entier',['#e03131','#c2255c'],['pop hits','dua lipa','the weeknd','taylor swift']),
 MK('i_hip','Hip-Hop & Trap','Rap américain et international',['#343a40','#862e9c'],['hip hop hits','drake','kendrick lamar','travis scott']),
 MK('i_rnb','R&B Soul','R&B fluide et soul',['#862e9c','#5f3dc4'],['rnb hits','sza','usher','rnb soul slow']),
 MK('i_lat','Latino & Reggaeton','Reggaeton, latin pop et bachata',['#f08c00','#e03131'],['reggaeton hits','bad bunny','shakira','latin pop hits']),
 MK('i_kpop','K-Pop','Les groupes coréens du moment',['#d6336c','#7048e8'],['kpop hits','blackpink','bts','newjeans']),
 MK('i_rock','Rock & Indie','Guitares et refrains qui restent',['#495057','#c92a2a'],['rock hits','indie rock','coldplay','imagine dragons']),
 MK('i_elec','Électro & House','Sets dance pour bouger',['#1098ad','#3b5bdb'],['house music hits','david guetta','calvin harris','electro dance hits']),
 MK('i_reg','Reggae & Dancehall','Vibrations des Caraïbes',['#2f9e44','#f08c00'],['reggae hits','dancehall hits','bob marley','shenseea']),
 MK('i_jazz','Jazz & Soul','Pour un moment élégant',['#5c3d2e','#c2255c'],['jazz classics','soul classics','nina simone','norah jones']),
 MK('i_lofi','Lo-fi & Étude','Beats calmes pour se concentrer',['#495057','#1098ad'],['lofi beats study','lofi hip hop','chillhop'])];
const AFR=[
 MK('a_afro','Afrobeats','Nigeria et Ghana : les plus gros hits',['#e8590c','#f08c00'],['afrobeats hits','burna boy','wizkid','davido','rema']),
 MK('a_ama','Amapiano','Afrique du Sud : log drums et groove',['#0ca678','#1098ad'],['amapiano hits','kabza de small','tyla','dj maphorisa']),
 MK('a_rum','Rumba & Ndombolo','Congo : rumba, soukous et ndombolo',['#c2255c','#f08c00'],['rumba congolaise hits','fally ipupa','ferre gola','koffi olomide']),
 MK('a_high','Highlife & Afro-Soul','Ghana et Nigeria : highlife et afro-soul',['#f59f00','#e8590c'],['highlife classics','afro soul hits','asa','simi']),
 MK('a_afpop','Afro-Pop & Francophone','Cameroun, Sénégal, Mali, Gabon…',['#d6336c','#862e9c'],['afro pop francophone hits','charlotte dipanda','youssou ndour','salif keita','fally ipupa']),
 MK('a_gnaw','Gqom & Afro House','Afrique du Sud : afro house et gqom',['#364fc7','#5f3dc4'],['afro house hits','black coffee','gqom hits','dj snake afro']),
 MK('a_gosp','Gospel Africain','Louange et adoration d\'Afrique',['#5f3dc4','#3b5bdb'],['african gospel worship','nathaniel bassey','sinach','gospel afro louange'])];
const IVO=[
 MK('c_cd','Coupé-Décalé','L\'ambiance d\'Abidjan',['#d6336c','#f08c00'],['coupé décalé hits','dj arafat','magic system','serge beynaud','josey']),
 MK('c_zou','Zouglou','Le style né des campus ivoiriens',['#e8590c','#2f9e44'],['zouglou hits','yodé et siro','espoir 2000','petit yodé','didi b zouglou']),
 MK('c_rap','Rap Ivoire','Le rap d\'Abidjan',['#364fc7','#5f3dc4'],['rap ivoirien hits','didi b','suspect 95','kerozen','himra']),
 MK('c_reg','Reggae Ivoire','Alpha Blondy, Tiken Jah et la relève',['#2f9e44','#f59f00'],['alpha blondy','tiken jah fakoly','reggae ivoirien','kajeem']),
 MK('c_gos','Gospel Ivoirien','Louange d\'Abidjan',['#5f3dc4','#3b5bdb'],['gospel ivoirien louange','gospel abidjan','eben ivoire','dena mwana']),
 MK('c_zk','Zouk & Love Ivoire','Slow, zouk et love ivoirien',['#c2255c','#862e9c'],['zouk ivoirien','meiway','love ivoirien','bobby zouk']),
 MK('c_new','Nouveautés Ivoire','Les sons du moment en Côte d\'Ivoire',['#0ca678','#1098ad'],['nouveauté ivoirienne clip','ivoire son du moment','abidjan hits','dj kerozen'])];
const ALLD=()=>[...aiDefs().personal,...MOODS,...INTL,...AFR,...IVO];
function aiDefs(){const P=profile(),seeds=SEEDS[DB.region]||SEEDS.def,base=[...new Set([...P.artists.slice(0,9),...seeds])];
 const C=[['#e8590c','#f08c00'],['#1c7ed6','#15aabf'],['#862e9c','#d6336c']];
 const dm=n=>{const a=[0,1,2].map(k=>base[(n*3+k)%base.length]);return{id:'dm'+(n+1),name:'Daily Mix '+(n+1),desc:a.join(', ')+' et plus',c:C[n],q:[...a,`${a[0]} feat`],per:3}};
 const after=new Date(Date.now()-30*864e5).toISOString().slice(0,10)+'T00:00:00Z',o={after,order:'viewCount'};
 const radarQ=DB.region==='FR'?'nouveau clip rap français officiel':'nouveau clip officiel afrobeats';
 return{personal:[dm(0),dm(1),dm(2),
  {id:'disc',name:'Découvertes',desc:'Des artistes proches de tes goûts, à découvrir',c:['#5f3dc4','#3b5bdb'],q:base.slice(0,3).map(a=>`${a} feat`),notBy:P.known,per:2},
  {id:'radar',name:'Radar des sorties',desc:'Les nouveaux clips les plus regardés du mois',c:['#0ca678','#1098ad'],q:[[radarQ,o],['new music video official',o]],per:2},
  {id:'hits',name:'Hits du moment',desc:'Le top des titres les plus populaires · '+REG[DB.region],c:['#e03131','#c2255c'],special:'chart'}]}}
async function buildDef(def){
 if(def.special==='chart'){const c=await cached('chart:'+DB.region,3*3600e3,()=>ytChart('10'));return spread(c.filter(t=>t.dur>=110&&t.dur<=420).slice(0,30))}
 return buildList(def.q,{n:28,per:def.per||2,notBy:def.notBy})}
async function getAi(def,force){const c=DB.aic[def.id];if(!force&&c&&Date.now()-c.t<12*3600e3&&c.v.length)return c.v;
 const v=await buildDef(def);DB.aic[def.id]={t:Date.now(),v:v.map(slim)};const ks=Object.keys(DB.aic);if(ks.length>40)delete DB.aic[ks.sort((a,b)=>DB.aic[a].t-DB.aic[b].t)[0]];saveSoon();return v}
const grad=d=>`background:linear-gradient(145deg,${d.c[0]},${d.c[1]})`;
const aiCard=d=>`<button class="aic" data-go="aipl" data-id="${d.id}" style="${grad(d)}"><span class="aiv">${ic('ai','',18)}</span><b>${esc(d.name)}</b><small>${esc(d.desc)}</small></button>`;
function aiView(){$('#main').innerHTML=`<h1>Playlists IA</h1><p class="sub">Des sélections intelligentes, créées pour toi d'après ce que tu écoutes et les titres les plus populaires.</p><h2>Faites pour toi</h2><div class="aigrid">${aiDefs().personal.map(aiCard).join('')}</div><h2>Côte d'Ivoire</h2><div class="aigrid">${IVO.map(aiCard).join('')}</div><h2>Afrique</h2><div class="aigrid">${AFR.map(aiCard).join('')}</div><h2>International</h2><div class="aigrid">${INTL.map(aiCard).join('')}</div><h2>Ambiances</h2><div class="aigrid">${MOODS.map(aiCard).join('')}</div>`}
let AIT=[],AIN='';
async function aiPlView(){
 const def=ALLD().find(d=>d.id===V.id);if(!def){go('ai',{},false);return}const tok=RT,m=$('#main');
 const hd=(mos,extra)=>`<div class="head">${backBtn}<div class="mosaic">${mos}</div><div><span class="s">Playlist IA · générée pour toi</span><h1>${esc(def.name)}</h1><span class="s">${esc(def.desc)}${extra||''}</span>`;
 if(!KEY()){m.innerHTML=hd('')+'</div></div><div class="note">Les playlists IA ont besoin de la clé YouTube (intégrée à l\'application).</div>';return}
 m.innerHTML=hd('')+'</div></div><p class="msg">Création de ta playlist…</p>';
 let tr;try{tr=await getAi(def,V.force)}catch(e){if(tok===RT)m.innerHTML=hd('')+'</div></div>'+errBox(e);return}
 if(tok!==RT)return;V.force=false;if(!tr.length){m.innerHTML=hd('')+'</div></div><p class="msg">Pas assez de résultats pour le moment. Réessaie plus tard.</p>';return}
 AIT=tr;AIN=def.name;const l=reg(tr),total=tr.reduce((s,t)=>s+(t.dur||0),0);
 m.innerHTML=hd(tr.slice(0,4).map(cvHTML).join(''),` · ${tr.length} titres · ${Math.round(total/60)} min`)+`<div class="acts"><button class="go" data-act="playall" data-l="${l}">Lecture</button><button class="sec" data-act="shuffleall" data-l="${l}">Aléatoire</button><button class="sec" data-act="aisave">Enregistrer</button><button class="sec" data-act="airegen">Régénérer</button></div></div></div><div class="list one">${tr.map((t,i)=>row(l,i,t,{rank:i+1})).join('')}</div>`}
ACTS.aisave=()=>{if(!AIT.length)return;DB.pl.push({id:'p'+Date.now(),name:AIN+' (IA)',tracks:AIT.map(slim)});save();sidebar();toast('Playlist enregistrée dans ta bibliothèque')};
ACTS.airegen=()=>{V.force=true;render()};
/* ---------- Mixage ---------- */
const MIXES=[
 {id:'afro',name:'Afrobeats Party',desc:'Les gros hits afro enchaînés',c:['#e8590c','#f08c00'],tags:['afrobeats hits'],q:['afrobeats hits','burna boy wizkid davido','afro party']},
 {id:'cd',name:'Coupé-Décalé',desc:'L\'ambiance d\'Abidjan sans coupure',c:['#d6336c','#f08c00'],tags:['coupé décalé hits'],q:['coupé décalé hits','dj arafat','magic system']},
 {id:'ama',name:'Amapiano',desc:'Log drums et groove continu',c:['#0ca678','#1098ad'],tags:['amapiano hits'],q:['amapiano hits','kabza de small','tyla']},
 {id:'rapfr',name:'Rap Français',desc:'Les sons rap qui tournent',c:['#1c7ed6','#364fc7'],tags:['rap français hits'],q:['rap français hits','ninho','jul']},
 {id:'rapci',name:'Rap Ivoirien',desc:'Le meilleur du rap d\'Abidjan',c:['#364fc7','#5f3dc4'],tags:['rap ivoirien hits'],q:['rap ivoirien hits','didi b','suspect 95']},
 {id:'zouk',name:'Zouk & Love',desc:'Slow et zouk sans interruption',c:['#c2255c','#862e9c'],tags:['zouk love hits'],q:['zouk love hits','kassav','zouk classiques']},
 {id:'rnb',name:'R&B Soul',desc:'R&B fluide du début à la fin',c:['#862e9c','#5f3dc4'],tags:['rnb hits'],q:['rnb hits','rnb soul slow','the weeknd']},
 {id:'pop',name:'Pop Hits',desc:'Les tubes pop internationaux',c:['#e03131','#c2255c'],tags:['pop hits'],q:['pop hits','dua lipa','bruno mars']},
 {id:'elec',name:'Électro / House',desc:'Un set house non-stop',c:['#1098ad','#3b5bdb'],tags:['house music hits'],q:['house music hits','electro dance hits','david guetta']},
 {id:'reg',name:'Reggae & Dancehall',desc:'Vibrations reggae et dancehall',c:['#2f9e44','#f08c00'],tags:['reggae hits'],q:['reggae hits','dancehall hits','alpha blondy']},
 {id:'chill',name:'Chill Mix',desc:'Un mix doux pour se détendre',c:['#3b5bdb','#15aabf'],tags:['chill vibes songs'],q:['chill vibes songs','lofi chill','rnb chill']},
 {id:'gym',name:'Workout Mix',desc:'Un mix qui pousse à bouger',c:['#e03131','#f08c00'],tags:['workout hits'],q:['workout hits','gym motivation music','trap workout']},
 {id:'y2k',name:'Années 2000',desc:'Les tubes 2000 mixés',c:['#5f3dc4','#d6336c'],tags:['hits 2000s'],q:['hits 2000s','tubes années 2000','rnb 2000s']}
];
async function startMix(def){
 if(!KEY()){toast('La clé YouTube est nécessaire pour le mixage');return}
 toast('Préparation du mix…',6000);
 let tr;try{tr=await buildList(def.q,{n:22,per:2})}catch(e){toast(errMsg(e));return}
 if(tr.length<3){toast('Pas assez de titres trouvés pour ce mix');return}
 await playList(tr,0,{mode:'audio',mix:{id:def.id,name:def.name,tags:def.tags,len:8,busy:false}});
 toast('Mix lancé : '+def.name);if(V.name==='mix')mixView()}
/* recherche intelligente : quand il reste peu de titres, on cherche des sons du même style (collaborations des derniers artistes + style du mix) */
async function refill(){const q0=Q,m=Q.mix;m.busy=true;
 try{const last=[...new Set(Q.list.slice(Math.max(0,Q.i-2),Q.i+1).map(artistOf).filter(Boolean))].slice(0,2);
  const tag=m.tags[Math.floor(Math.random()*m.tags.length)],qs=[...last.map(a=>`${a} feat`),tag];if(last[0])qs.push(last[0]);
  const excl=new Set(Q.list.map(key)),more=await buildList(qs,{n:10,per:1,excl});
  if(Q===q0&&Q.mix===m)Q.list.push(...more)}catch(e){}
 m.busy=false}
window.mixTick=()=>{const m=Q.mix;if(!m||m.busy||Q.list.length-Q.i>5)return;refill()};
const mixBar=()=>Q.mix?`<div class="mixbar"><b>${ic('mix','',16)} Mix en cours : ${esc(Q.mix.name)}</b><button class="sec" data-act="mixnext">Enchaîner maintenant</button><button class="sec" data-act="mixstop">Arrêter le mixage</button></div>`:'';
function mixView(){$('#main').innerHTML=`<h1>Mixage</h1><p class="sub">Les titres s'enchaînent comme chez un DJ (fondu enchaîné) et Stream'z cherche tout seul des sons du même style pour que la musique ne s'arrête jamais.</p>${mixBar()}<div class="aigrid">${MIXES.map(d=>`<button class="mixc${Q.mix&&Q.mix.id===d.id?' on':''}" data-act="mix" data-id="${d.id}" style="${grad(d)}"><span class="aiv">${ic('mix','',18)}</span><b>${esc(d.name)}</b><small>${esc(d.desc)}</small></button>`).join('')}</div><div class="note">Astuce : pendant la lecture, le bouton ${ic('mix','',14)} de la vue « En lecture » lance un mix à partir du titre en cours.</div>`}
ACTS.mix=(t,a)=>startMix(MIXES.find(d=>d.id===a.dataset.id));
ACTS.mixnext=()=>{const c=posDur()[0];if(Q.mix&&c<90){toast('Le mixage peut couper le son après 1 min 30 de lecture (encore '+Math.ceil(90-c)+' s)');return}
 if(Q.mix&&canCross()&&isPlaying()&&!XF)startCross(Q.mix.len||8);else next(1)};
setInterval(()=>{const b=document.querySelector('[data-act=mixnext]');if(!b||!Q.mix)return;const c=posDur()[0],ok=c>=90;b.disabled=!ok;b.textContent=ok?'Enchaîner maintenant':'Mixer dans '+Math.ceil(90-c)+' s'},1000);
ACTS.mixstop=()=>{Q.mix=null;if(cur)$('#capt').innerHTML=`${esc(cur.title)}<small>${esc(cur.by)}</small>`;toast('Mixage arrêté');if(V.name==='mix')mixView()};
$('#nvmix').onclick=()=>{if(!cur){return}const a=artistOf(cur)||cur.title;closeNow();startMix({id:'seed',name:a,tags:[a],q:[a,`${a} feat`,`${cur.title} ${a}`]})};
/* ---------- Vidéos ---------- */
const VCATS=[['all','Tendances',''],['music','Musique','10'],['live','Concerts & live',null],['fun','Humour','23'],['ent','Divertissement','24'],['sport','Sport','17'],['news','Actualités','25'],['game','Jeux vidéo','20']];
function videosView(){V.vc=V.vc||'all';const tok=RT,m=$('#main'),c=VCATS.find(x=>x[0]===V.vc)||VCATS[0];
 m.innerHTML=`<h1>Vidéos</h1><p class="sub">Les vidéos les plus regardées · ${REG[DB.region]}</p><div class="chips">${VCATS.map(([id,n])=>`<button class="chip${V.vc===id?' on':''}" data-act="vcat" data-id="${id}">${n}</button>`).join('')}</div><div id="vres"><p class="msg">Chargement…</p></div>`;
 if(!KEY()){$('#vres').innerHTML='<div class="note">Les vidéos ont besoin de la clé YouTube (intégrée à l\'application).</div>';return}
 const job=V.vc==='live'?cached('v:live:'+DB.region,3*3600e3,()=>ytSearch('concert live officiel',{video:1,max:30})):cached('v:'+V.vc+':'+DB.region,2*3600e3,()=>ytChart(c[2],true));
 job.then(x=>{if(tok!==RT)return;const el=$('#vres');el.innerHTML='';if(!x.length){el.innerHTML='<p class="msg">Aucune vidéo pour le moment.</p>';return}sec(el,c[1],x.slice(0,40),{})}).catch(e=>{if(tok===RT)$('#vres').innerHTML=errBox(e)})}
ACTS.vcat=(t,a)=>{V.vc=a.dataset.id;render()};
/* ---------- Téléchargés ---------- */
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('streamz',1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('meta',{keyPath:'id'});d.createObjectStore('blobs',{keyPath:'id'})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const tx=async(store,mode,fn)=>{const d=await idb();return new Promise((res,rej)=>{const t=d.transaction(store,mode);let out;const q=fn(t.objectStore(store));if(q)q.onsuccess=()=>{out=q.result};t.oncomplete=()=>{d.close();res(out)};t.onerror=()=>{d.close();rej(t.error)}})};
let DLM=[];const loadDl=async()=>{try{DLM=(await tx('meta','readonly',s=>s.getAll()))||[]}catch(e){DLM=[]}};
const dlTrack=m=>({title:m.title,by:m.by,img:m.img,dl:m.id,video:m.kind==='video',vid:m.kind==='video',dur:m.dur});
window.dlTracks=()=>DLM.map(dlTrack);
window.dlUrl=async id=>{const b=await tx('blobs','readonly',s=>s.get(id));if(!b)throw new Error('absent');return URL.createObjectURL(b.blob)};
const EXT_A=/^(mp3|ogg|oga|flac|m4a|aac|wav|opus)$/i,EXT_V=/^(mp4|m4v|ogv|webm|mkv|avi|mpeg|mpg)$/i;
const extOf=u=>((String(u).split('?')[0].split('.').pop())||'').toLowerCase().slice(0,5);
async function dlOptions(t){const o=[];
 if(t.arc){const m=await G(`https://archive.org/metadata/${t.arc}`);(m.files||[]).forEach(f=>{const n=f.name||'',x=extOf(n),kind=EXT_V.test(x)?'video':EXT_A.test(x)?'audio':null;if(!kind||f.source==='metadata')return;
  o.push({kind,label:`${f.format||x.toUpperCase()} · ${f.size?(f.size/1048576).toFixed(1)+' Mo':'taille ?'}`,url:`https://archive.org/download/${t.arc}/${E(n)}`,ext:x})})}
 if(t.dlok&&t.url)o.push({kind:'audio',label:'MP3 · téléchargement autorisé par l\'artiste',url:t.url,ext:'mp3'});
 if(t.dlurl)o.push({kind:'audio',label:'MP3 · téléchargement autorisé par l\'artiste',url:t.dlurl,ext:'mp3'});
 if(t.ep&&t.url){const x=extOf(t.url);o.push({kind:t.video?'video':'audio',label:t.video?'Vidéo du podcast':'Épisode (audio)',url:t.url,ext:/^[a-z0-9]{2,4}$/.test(x)?x:(t.video?'mp4':'mp3')})}
 /* chaque version qui n'est pas déjà du MP3 peut aussi être convertie en MP3 (extraction du son) */
 o.slice().forEach(x=>{if(x.ext!=='mp3'&&!x.conv)o.push({kind:'audio',conv:true,label:`MP3 · extrait de : ${x.label}`,url:x.url,ext:'mp3',src:x.kind})});
 return o}
/* ----- conversion en MP3 (dans l'application, sans serveur) : décodage du son du fichier puis encodage lamejs ----- */
let lameP=null;
const loadLame=()=>window.lamejs&&window.lamejs.Mp3Encoder?Promise.resolve():(lameP||(lameP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='lame.min.js';s.onload=()=>res();s.onerror=()=>{lameP=null;rej(new Error('lame'))};document.head.appendChild(s)})));
const tick=()=>new Promise(r=>setTimeout(r,0));
async function toMp3(blob,kbps,onp){
 if(blob.size>400*1048576)throw new Error('big');
 await loadLame();onp('Lecture du fichier…',0);
 const buf=await blob.arrayBuffer(),AC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
 let ab;try{ab=await new AC(2,44100,44100).decodeAudioData(buf)}catch(e){throw new Error('decode')}
 if(ab.length>44100*60*75)throw new Error('big');
 const ch=ab.numberOfChannels>1?2:1,enc=new lamejs.Mp3Encoder(ch,44100,kbps),L=ab.getChannelData(0),R=ch>1?ab.getChannelData(1):null,out=[],N=ab.length,CH=1152*16;
 const i16=(a,o,n)=>{const r=new Int16Array(n);for(let i=0;i<n;i++){const v=Math.max(-1,Math.min(1,a[o+i]));r[i]=v<0?v*32768:v*32767}return r};
 for(let o=0,k=0;o<N;o+=CH,k++){const n=Math.min(CH,N-o),d=ch>1?enc.encodeBuffer(i16(L,o,n),i16(R,o,n)):enc.encodeBuffer(i16(L,o,n));if(d.length)out.push(new Uint8Array(d));
  if(k%12===0){onp('Conversion en MP3…',o/N);await tick()}}
 const f=enc.flush();if(f.length)out.push(new Uint8Array(f));onp('Conversion en MP3…',1);
 return new Blob(out,{type:'audio/mpeg'})}
const convErr=e=>e&&e.message==='big'?'Fichier trop volumineux pour être converti dans l\'application.':'Ce format ne peut pas être converti ici.';
async function fetchBin(url,onp){
 if(window.api.bin){const id='b'+Date.now();if(window.api.onBin)window.api.onBin(p=>{if(p.id===id)onp(p.loaded,p.total)});const r=await window.api.bin(url,id);return new Blob([r.data],{type:r.type})}
 const r=await fetch(url);if(!r.ok)throw new Error('HTTP '+r.status);const tot=+r.headers.get('content-length')||0;
 if(!r.body||!r.body.getReader){const b=await r.blob();onp(b.size,b.size);return b}
 const rd=r.body.getReader(),ch=[];let l=0;for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);l+=value.length;onp(l,tot)}
 return new Blob(ch,{type:r.headers.get('content-type')||''})}
const safeName=(m)=>(m.by+' - '+m.title).replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim().slice(0,90)+'.'+(m.ext||'bin');
function saveToDevice(blob,m){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=safeName(m);document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(a.href)},4000)}
function renderOpts(t,opts){const b=$('#dlbody'),kinds=[...new Set(opts.map(o=>o.kind))];
 b.innerHTML=`<p class="s">Choisis le type et la version à télécharger :</p><div class="opt">${kinds.map((k,i)=>`<label><input type="radio" name="dk" value="${k}"${i?'':' checked'}>${k==='audio'?'Son (audio)':'Vidéo'}</label>`).join('')}</div><select id="dlv"></select><div id="dlbrw" hidden><label class="s">Qualité MP3</label><select id="dlbr"><option value="128">128 kbit/s (léger)</option><option value="192" selected>192 kbit/s (recommandé)</option><option value="256">256 kbit/s</option><option value="320">320 kbit/s (qualité maximale)</option></select></div><div class="pbar" hidden><i></i></div><p class="s" id="dls"></p><div class="acts"><button type="button" class="go" id="dlgo">Télécharger</button></div>`;
 const fill=()=>{const k=b.querySelector('input[name=dk]:checked').value;$('#dlv').innerHTML=opts.map((o,i)=>o.kind===k?`<option value="${i}">${esc(o.label)}</option>`:'').join('');br()};
 const br=()=>{$('#dlbrw').hidden=!(opts[+$('#dlv').value]||{}).conv};
 fill();$('#dlv').onchange=br;b.querySelectorAll('input[name=dk]').forEach(r=>r.onchange=fill);$('#dlgo').onclick=()=>doDl(t,opts[+$('#dlv').value])}
async function doDl(t,o){const bar=$('#dlbody .pbar'),pi=bar.querySelector('i'),st=$('#dls'),go=$('#dlgo');bar.hidden=false;go.disabled=true;st.textContent='Téléchargement…';
 try{const blob=await fetchBin(o.url,(l,tot)=>{pi.style.width=(tot?l/tot*100:50)+'%';st.textContent=tot?`${(l/1048576).toFixed(1)} / ${(tot/1048576).toFixed(1)} Mo`:`${(l/1048576).toFixed(1)} Mo`});
  if(!blob.size)throw new Error('vide');
  let out=blob,label=o.label;
  if(o.conv){const kb=+$('#dlbr').value||192;pi.style.width='0%';
   try{out=await toMp3(blob,kb,(m,p)=>{st.textContent=m;pi.style.width=Math.round(p*100)+'%'});label='MP3 '+kb+' kbit/s'}
   catch(e){st.textContent=convErr(e);go.disabled=false;return}}
  const id='d'+Date.now(),meta={id,title:t.title,by:t.by,img:coverOf(t)||t.img,kind:o.kind,ext:o.ext,label,size:out.size,dur:t.dur,ts:Date.now()};
  await tx('blobs','readwrite',s=>s.put({id,blob:out}));await tx('meta','readwrite',s=>s.put(meta));DLM.push(meta);pi.style.width='100%';
  st.innerHTML=`Terminé (${(out.size/1048576).toFixed(1)} Mo) : disponible hors ligne dans « Téléchargés ».`;
  if(!window.Capacitor){const b=document.createElement('button');b.type='button';b.className='sec';b.textContent='Enregistrer le fichier sur l\'appareil';b.onclick=()=>saveToDevice(out,meta);st.after(b)}
  toast('Téléchargé : '+t.title);if(V.name==='dl')dlView();
 }catch(e){st.innerHTML=`Échec : ce serveur n'autorise pas le téléchargement depuis l'application. <a href="${esc(o.url)}" target="_blank" rel="noopener noreferrer" style="color:var(--ac)">Ouvrir le fichier dans le navigateur</a>`;go.disabled=false}}
async function openDl(t){
 if(!t)return;const dg=$('#dldg'),b=$('#dlbody');$('#dlt').textContent=t.title;
 if(!dg.open)dg.showModal();
 if(t.dl){b.innerHTML='<p>Ce titre est déjà téléchargé.</p>';return}
 if(t.yt){b.innerHTML=`<p>Les titres et vidéos YouTube ne peuvent pas être téléchargés depuis Stream'z : les conditions de YouTube et les droits des artistes ne le permettent pas. YouTube Premium propose le téléchargement officiel dans son application.</p><p><a class="ytlink" href="${esc(ytLink(t))}" target="_blank" rel="noopener noreferrer">${ic('yt','',18)} Ouvrir sur YouTube</a></p><p>Tu peux chercher une version libre de ce titre (Audius, Jamendo, Internet Archive) : elle se télécharge en MP3, et les vidéos téléchargeables peuvent être converties en MP3 (128 à 320 kbit/s).</p><button type="button" class="go" id="dlfind">Chercher une version téléchargeable</button><div id="dlres"></div>`;
  $('#dlfind').onclick=async()=>{const r=$('#dlres');r.innerHTML='<p class="msg">Recherche…</p>';const q=artistOf(t)+' '+t.title;
   const all=(await Promise.allSettled([F.audius(q),F.jamendo(q),F.archive(q)])).flatMap(x=>x.value||[]).filter(x=>x.dlok||x.dlurl||x.arc).slice(0,8);
   if(!all.length){r.innerHTML='<p>Aucune version libre trouvée.</p>';return}
   r.innerHTML=all.map((x,i)=>`<div class="row" data-pick="${i}" style="cursor:pointer"><img src="${esc(x.img||'mark.png')}" alt=""><div class="tx"><span class="t">${esc(x.title)}</span><span class="s">${esc(x.by)}</span></div></div>`).join('');
   r.querySelectorAll('[data-pick]').forEach(el=>el.onclick=()=>openDl(all[+el.dataset.pick]))};return}
 b.innerHTML='<p class="msg">Recherche des versions disponibles…</p>';
 let opts=[];try{opts=await dlOptions(t)}catch(e){}
 if(!opts.length){b.innerHTML='<p>Aucune version téléchargeable pour ce titre. Seules les sources qui l\'autorisent (Internet Archive, Audius, Jamendo, épisodes de podcasts) proposent le téléchargement.</p>';return}
 renderOpts(t,opts)}
ACTS.dl=t=>openDl(t);$('#nvdl').onclick=()=>cur&&openDl(cur);
const mo=n=>(n/1048576).toFixed(1)+' Mo';
async function dlView(){
 const m=$('#main'),tok=RT;await loadDl();if(tok!==RT)return;const list=DLM.slice().sort((a,b)=>b.ts-a.ts),tracks=list.map(dlTrack),l=reg(tracks);
 m.innerHTML=`<h1>Téléchargés</h1><p class="sub">Tes sons et vidéos enregistrés sur cet appareil, disponibles hors ligne.</p>${list.length?'':`<div class="note">Rien pour l'instant. Clique sur ${ic('dl','',15)} à côté d'un titre pour choisir ce que tu veux enregistrer et dans quelle version (audio, vidéo, qualité).<br><br>Sources qui autorisent le téléchargement : Internet Archive, Audius (si l'artiste l'autorise), Jamendo et épisodes de podcasts. Les titres YouTube ne peuvent pas être téléchargés ici : YouTube Premium le permet officiellement dans son application.</div>`}<div class="list one">${list.map((x,i)=>`<div class="row" data-act="play" data-l="${l}" data-i="${i}">${x.img?`<img src="${esc(x.img)}" alt="" onerror="this.style.visibility='hidden'">`:'<img alt="" style="visibility:hidden">'}<div class="tx"><span class="t">${esc(x.title)}</span><span class="s">${esc(x.by)} · ${x.kind==='video'?'Vidéo':'Audio'} ${esc((x.ext||'').toUpperCase())} · ${mo(x.size)}</span></div>${window.Capacitor?'':`<button class="ib" data-act="dlsave" data-l="${l}" data-i="${i}" aria-label="Enregistrer le fichier" title="Enregistrer le fichier">${ic('dl','',16)}</button>`}${x.kind==='video'?`<button class="ib mp3b" data-act="dlmp3" data-l="${l}" data-i="${i}" aria-label="Convertir en MP3" title="Convertir cette vidéo en MP3">MP3</button>`:''}<button class="ib" data-act="dldel" data-l="${l}" data-i="${i}" aria-label="Supprimer">${ic('x','',15)}</button></div>`).join('')}</div><p class="s" id="dlst" style="margin-top:14px"></p>`;
 try{const e=await navigator.storage.estimate();if(e&&e.usage!=null&&tok===RT)$('#dlst').textContent=`Espace utilisé par Stream'z : ${mo(e.usage)}`}catch(e){}}
ACTS.dlsave=async t=>{try{const b=await tx('blobs','readonly',s=>s.get(t.dl)),m=DLM.find(x=>x.id===t.dl);saveToDevice(b.blob,m)}catch(e){toast('Fichier introuvable')}};
ACTS.dlmp3=async(t,a)=>{const m=DLM.find(x=>x.id===t.dl);if(!m||a.dataset.busy)return;a.dataset.busy=1;const old=a.textContent;
 try{const b=await tx('blobs','readonly',s=>s.get(m.id));if(!b)throw new Error('absent');
  const out=await toMp3(b.blob,192,(msg,p)=>{a.textContent=Math.round(p*100)+'%'});
  const id='d'+Date.now(),meta={id,title:m.title,by:m.by,img:m.img,kind:'audio',ext:'mp3',label:'MP3 192 kbit/s',size:out.size,dur:m.dur,ts:Date.now()};
  await tx('blobs','readwrite',s=>s.put({id,blob:out}));await tx('meta','readwrite',s=>s.put(meta));DLM.push(meta);toast('MP3 créé : '+m.title);dlView()}
 catch(e){toast(convErr(e));a.textContent=old;delete a.dataset.busy}};
ACTS.dldel=async t=>{try{await tx('blobs','readwrite',s=>s.delete(t.dl));await tx('meta','readwrite',s=>s.delete(t.dl))}catch(e){}DLM=DLM.filter(x=>x.id!==t.dl);toast('Supprimé');dlView()};
/* ----- convertisseur : ta propre vidéo ou ton propre fichier audio -> MP3 hors ligne ----- */
const _dv=dlView;
dlView=async function(){await _dv();const m=$('#main');if(!m||V.name!=='dl'||$('#cvt'))return;
 const h=m.querySelector('.sub');const box=document.createElement('div');box.id='cvt';box.className='note cvt';
 box.innerHTML=`<b>Convertisseur MP3</b><p class="s">Choisis une vidéo ou un fichier audio qui est sur ton appareil : Stream'z en extrait le son en MP3 et le garde dans « Téléchargés », lisible hors ligne. Les vidéos YouTube ne peuvent pas être converties ici (conditions de YouTube et droits des artistes).</p>
 <div class="cvr"><input type="file" id="cvf" accept="video/*,audio/*"><select id="cvb"><option value="128">128 kbit/s</option><option value="192" selected>192 kbit/s</option><option value="256">256 kbit/s</option><option value="320">320 kbit/s</option></select><button type="button" class="go" id="cvg">Convertir en MP3</button></div><div class="pbar" hidden><i></i></div><p class="s" id="cvs"></p>`;
 (h||m.firstChild).after(box);
 $('#cvg').onclick=async()=>{const fl=$('#cvf').files[0],st=$('#cvs'),bar=box.querySelector('.pbar'),pi=bar.querySelector('i'),go=$('#cvg');
  if(!fl){st.textContent='Choisis d\'abord un fichier.';return}
  go.disabled=true;bar.hidden=false;pi.style.width='0%';
  try{const kb=+$('#cvb').value||192,out=await toMp3(fl,kb,(msg,p)=>{st.textContent=msg;pi.style.width=Math.round(p*100)+'%'});
   const base=fl.name.replace(/\.[^.]+$/,''),sp=base.split(/\s+-\s+/),by=sp.length>1?sp[0].trim():'Mes fichiers',title=(sp.length>1?sp.slice(1).join(' - '):base).trim();
   const id='d'+Date.now(),meta={id,title,by,img:'',kind:'audio',ext:'mp3',label:'MP3 '+kb+' kbit/s',size:out.size,dur:0,ts:Date.now()};
   await tx('blobs','readwrite',s=>s.put({id,blob:out}));await tx('meta','readwrite',s=>s.put(meta));DLM.push(meta);toast('MP3 créé : '+title);dlView()}
  catch(e){st.textContent=convErr(e);go.disabled=false}}};
/* ---------- Picture-in-picture ---------- */
let pipWin=null;
Object.defineProperty(window,'pipWindow',{get:()=>pipWin});
async function togglePip(){
 if(window.StreamzNative){try{StreamzNative.enter()}catch(e){}return}
 if(!cur){toast('Lance d\'abord un titre');return}
 if(pipWin){try{pipWin.close()}catch(e){}return}
 if(!cur.yt&&cur.video&&vmode==='video'&&document.pictureInPictureEnabled){try{document.pictureInPictureElement?await document.exitPictureInPicture():await vid.requestPictureInPicture()}catch(e){toast('Picture-in-picture indisponible pour cette vidéo')}return}
 if(window.documentPictureInPicture){try{await openDocPip();return}catch(e){}}
 if(cur.yt&&window.api&&window.api.isElectron){const t=posDur()[0];try{yt.pauseVideo()}catch(e){}window.open(`https://www.youtube.com/embed/${cur.yt}?autoplay=1&start=${Math.floor(t)}&rel=0&modestbranding=1`,'streamz-pip','popup=yes,width=480,height=300');return}
 toast('Le picture-in-picture n\'est pas disponible sur ce navigateur')}
async function openDocPip(){
 const video=!!cur.yt&&vmode==='video',w=await documentPictureInPicture.requestWindow({width:video?440:320,height:video?330:370}),d=w.document;pipWin=w;let paused=false,wasPlaying=false;
 try{
  d.title="Stream'z";const st=d.createElement('style');
  st.textContent='html,body{margin:0;height:100%;background:#0b0d12;color:#fff;font:13px system-ui,sans-serif}#a{position:absolute;inset:0 0 54px 0;background:#000;display:grid;place-items:center;overflow:hidden}#a img{width:100%;height:100%;object-fit:cover}#a img.nocov{object-fit:contain;padding:18%}#c{position:absolute;left:0;right:0;bottom:0;height:54px;display:flex;align-items:center;gap:6px;padding:0 10px;box-sizing:border-box}#c b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#c button{background:none;border:0;color:#fff;font-size:18px;cursor:pointer;width:34px;height:34px;border-radius:50%}#c button:hover{background:#ffffff26}';
  d.head.appendChild(st);d.body.innerHTML='<div id="a"></div><div id="c"><b id="t"></b><button id="pv" aria-label="Précédent">⏮</button><button id="pp" aria-label="Lecture">⏯</button><button id="nx" aria-label="Suivant">⏭</button></div>';
  d.getElementById('pv').onclick=()=>$('#pv').click();d.getElementById('pp').onclick=togglePlay;d.getElementById('nx').onclick=()=>$('#nx').click();
  if(video){
   const t0=posDur()[0],was=isPlaying();wasPlaying=was;try{yt.pauseVideo();paused=true}catch(e){}
   const h=d.createElement('div');h.id='pyt';h.style.cssText='width:100%;height:100%';d.getElementById('a').appendChild(h);
   await new Promise((res,rej)=>{const s=d.createElement('script');s.src='https://www.youtube.com/iframe_api';w.onYouTubeIframeAPIReady=res;s.onerror=()=>rej(new Error('yt'));d.head.appendChild(s);setTimeout(()=>rej(new Error('timeout')),9000)});
   pipYT=new w.YT.Player('pyt',{width:'100%',height:'100%',videoId:cur.yt,playerVars:{autoplay:was?1:0,start:Math.floor(t0),playsinline:1,rel:0,origin:location.origin},events:{
    onStateChange:e=>{setPlayIcon(e.data===1);if(e.data===1)ytSkips=0;if(e.data===0)ended()},onError:e=>yerr(0)(e)}});
  }
  w.addEventListener('pagehide',pipClosed);$('#pipb').classList.add('on');window.pipRefresh();
 }catch(e){try{w.close()}catch(x){}pipWin=null;pipYT=null;if(paused&&wasPlaying){try{yt.playVideo()}catch(x){}}throw e}}
function pipClosed(){const was=pipYT;pipWin=null;$('#pipb').classList.remove('on');
 if(was){let t=0,pl=false;try{t=was.getCurrentTime();pl=was.getPlayerState()===1}catch(e){}pipYT=null;
  if(cur&&cur.yt&&yt){try{gain=[1,1];yt.loadVideoById({videoId:cur.yt,startSeconds:t});applyVol();if(!pl)setTimeout(()=>{try{yt.pauseVideo()}catch(e){}},900)}catch(e){}}}
 if(nowOpen)layoutNow()}
window.pipRefresh=()=>{if(!pipWin||!cur)return;try{const d=pipWin.document,a=d.getElementById('a');d.getElementById('t').textContent=cur.title+' · '+cur.by;
 if(pipYT&&!cur.yt){try{pipYT.destroy()}catch(e){}pipYT=null;a.innerHTML=''}
 if(!pipYT){const u=coverOf(cur);a.innerHTML=`<img src="${esc(u||'mark.png')}" alt=""${u?'':' class="nocov"'}>`}}catch(e){}};
$('#pipb').onclick=$('#nvpip').onclick=togglePip;
if(window.StreamzNative)setInterval(()=>{try{StreamzNative.setPip(!!cur&&(!!cur.yt||!!cur.video)&&vmode==='video'&&isPlaying())}catch(e){}},1000);
/* ---------- enregistrement des vues ---------- */
Object.assign(VIEWS,{ai:aiView,aipl:aiPlView,mix:mixView,videos:videosView,dl:dlView});
window.featuresInit=()=>{loadDl()};
})();
