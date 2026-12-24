/* Stream'z : comptes utilisateurs (Firebase Authentication + Firestore, via leurs API REST, sans SDK) */
(()=>{'use strict';
const FB=(window.STREAMZ_CONFIG&&window.STREAMZ_CONFIG.firebase)||{},OK=!!(FB.apiKey&&FB.projectId);
const AV=['🎧','🎤','🎸','🥁','🎹','🎷','🎺','🪘','🦁','🐆','🦜','🌴','🔥','⚡','🌙','🌈'],AC=['#e03131','#e8590c','#f08c00','#2f9e44','#0ca678','#1098ad','#1c7ed6','#5f3dc4','#862e9c','#d6336c'];
const IDT='https://identitytoolkit.googleapis.com/v1/accounts:',STK='https://securetoken.googleapis.com/v1/token',
 FS=()=>`https://firestore.googleapis.com/v1/projects/${FB.projectId}/databases/(default)/documents/users/`;
const ERR={EMAIL_EXISTS:'Cette adresse e-mail a déjà un compte.',INVALID_LOGIN_CREDENTIALS:'E-mail ou mot de passe incorrect.',INVALID_PASSWORD:'E-mail ou mot de passe incorrect.',EMAIL_NOT_FOUND:'Aucun compte avec cette adresse.',
 INVALID_EMAIL:'Adresse e-mail invalide.',MISSING_PASSWORD:'Saisis ton mot de passe.',WEAK_PASSWORD:'Mot de passe trop court (6 caractères minimum).',USER_DISABLED:'Ce compte est désactivé.',
 TOO_MANY_ATTEMPTS_TRY_LATER:'Trop d\'essais. Réessaie dans quelques minutes.',OPERATION_NOT_ALLOWED:'La connexion par e-mail n\'est pas activée dans ton projet Firebase.',CREDENTIAL_TOO_OLD_LOGIN_AGAIN:'Reconnecte-toi pour continuer.',TOKEN_EXPIRED:'Session expirée : reconnecte-toi.',INVALID_REFRESH_TOKEN:'Session expirée : reconnecte-toi.',USER_NOT_FOUND:'Session expirée : reconnecte-toi.'};
const frErr=e=>{const m=String(e&&e.message||e),k=Object.keys(ERR).find(x=>m.includes(x));if(k)return ERR[k];if(/Failed to fetch|NetworkError|network|ERR_/i.test(m))return'Pas de connexion Internet.';if(/PERMISSION_DENIED|403/.test(m))return'Accès refusé : vérifie les règles Firestore de ton projet.';return'Erreur : '+m.slice(0,120)};
async function req(url,method,body,tok){const h={'Content-Type':'application/json'};if(tok)h.Authorization='Bearer '+tok;
 let r;if(window.api&&window.api.req)r=await window.api.req(url,method||'GET',h,body?JSON.stringify(body):null);
 else{const x=await fetch(url,{method:method||'GET',headers:h,body:body?JSON.stringify(body):undefined});let j=null;try{j=await x.json()}catch(e){}r={status:x.status,json:j}}
 if(r.status>=400){const m=(r.json&&r.json.error&&(r.json.error.message||r.json.error.status))||('HTTP '+r.status);const e=new Error(m);e.status=r.status;throw e}return r.json}
const A=()=>DB.acct||null;let idTok='',idExp=0,busy=false,pushT=null,lastH='';
const st=s=>{const e=document.getElementById('acst');if(e)e.textContent=s||''};
async function token(){const a=A();if(!a)throw new Error('USER_NOT_FOUND');if(idTok&&Date.now()<idExp-60e3)return idTok;
 const r=await req(`${STK}?key=${FB.apiKey}`,'POST',{grant_type:'refresh_token',refresh_token:a.refresh});idTok=r.id_token;idExp=Date.now()+(+r.expires_in||3600)*1e3;if(r.refresh_token&&r.refresh_token!==a.refresh){a.refresh=r.refresh_token;save()}return idTok}
/* ---- données synchronisées ---- */
function payload(){const p={likes:DB.likes||[],pl:DB.pl||[],plays:(DB.plays||[]).slice(0,300),au:DB.au||null,cc:DB.cc||null,fade:DB.fade||null,theme:DB.theme||null,recent:(DB.recent||[]).slice(0,10),region:DB.region,name:A()&&A().name,av:A()&&A().av};
 let s=JSON.stringify(p);if(s.length>900000){p.plays=p.plays.slice(0,60);s=JSON.stringify(p)}return s}
const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h+':'+s.length};
function union(a,b,k){const seen=new Set(),o=[];[...(a||[]),...(b||[])].forEach(x=>{const i=k(x);if(i!=null&&!seen.has(i)){seen.add(i);o.push(x)}});return o}
function apply(d,merge){
 if(merge){DB.likes=union(DB.likes,d.likes,t=>key(t));DB.pl=union(DB.pl,d.pl,p=>p.id);DB.plays=union(d.plays,DB.plays,p=>(key(p)||'')+'|'+(p.ts||p.t||'')).slice(0,300);DB.recent=union(DB.recent,d.recent,x=>x).slice(0,10)}
 else{DB.likes=d.likes||[];DB.pl=d.pl||[];DB.plays=d.plays||[];DB.recent=d.recent||[]}
 ['au','cc','fade'].forEach(k=>{if(d[k])DB[k]=d[k]});if(d.region&&!merge)DB.region=d.region;
 const a=A();if(a){if(d.name)a.name=d.name;if(d.av!=null)a.av=d.av}
 if(d.theme){DB.theme=d.theme;if(window.v7Theme)v7Theme(d.theme,false)}
 try{cfgLoad();applyAU()}catch(e){}save();try{render()}catch(e){}ui()}
const pull=async()=>{const a=A(),t=await token();try{const r=await req(FS()+a.uid,'GET',null,t),f=r.fields||{};const raw=f.data&&f.data.stringValue||'';return{rev:+(f.rev&&f.rev.integerValue||0),raw,data:raw?JSON.parse(raw):null}}catch(e){if(e.status===404||/NOT_FOUND/.test(e.message))return null;throw e}};
async function push(force){const a=A();if(!a||busy)return;const s=payload(),h=hash(s);if(!force&&h===lastH)return;busy=true;st('Synchronisation…');
 try{const t=await token(),rev=Date.now();await req(`${FS()}${a.uid}?updateMask.fieldPaths=data&updateMask.fieldPaths=rev`,'PATCH',{fields:{data:{stringValue:s},rev:{integerValue:String(rev)}}},t);a.rev=rev;lastH=h;save();st('Synchronisé à '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}))}
 catch(e){st('Synchronisation impossible : '+frErr(e))}busy=false}
async function sync(first){const a=A();if(!a)return;busy=true;st('Synchronisation…');let rem;
 try{rem=await pull()}catch(e){busy=false;st('Hors ligne : '+frErr(e));return}busy=false;
 lastH='';
 if(rem&&rem.data){if(first){apply(rem.data,true)}else if(rem.rev>(a.rev||0)){apply(rem.data,false);lastH=hash(payload());a.rev=rem.rev;save()}else lastH=hash(rem.raw)}
 await push(false)}
/* ---- connexion ---- */
function setAcct(r,name){idTok=r.idToken;idExp=Date.now()+(+r.expiresIn||3600)*1e3;DB.acct={uid:r.localId,email:r.email,refresh:r.refreshToken,name:name||r.displayName||(r.email||'').split('@')[0],av:(DB.acct&&DB.acct.av)||0,rev:0};save();ui()}
async function signUp(email,pw,name){const r=await req(`${IDT}signUp?key=${FB.apiKey}`,'POST',{email,password:pw,returnSecureToken:true});setAcct(r,name);
 try{await req(`${IDT}update?key=${FB.apiKey}`,'POST',{idToken:r.idToken,displayName:name,returnSecureToken:false})}catch(e){}await sync(true)}
async function signIn(email,pw){const r=await req(`${IDT}signInWithPassword?key=${FB.apiKey}`,'POST',{email,password:pw,returnSecureToken:true});setAcct(r);await sync(true)}
async function reset(email){await req(`${IDT}sendOobCode?key=${FB.apiKey}`,'POST',{requestType:'PASSWORD_RESET',email})}
async function logout(){if(!A())return;await push(true).catch(()=>{});DB.acct=null;DB.likes=[];DB.pl=[];DB.plays=[];DB.recent=[];idTok='';save();try{render()}catch(e){}ui()}
async function delAcct(){const a=A(),t=await token();try{await req(FS()+a.uid,'DELETE',null,t)}catch(e){}await req(`${IDT}delete?key=${FB.apiKey}`,'POST',{idToken:t});DB.acct=null;DB.likes=[];DB.pl=[];DB.plays=[];DB.recent=[];save();try{render()}catch(e){}ui()}
/* ---- interface ---- */
const $a=s=>document.querySelector(s),av=a=>{const i=(a&&a.av)||0;return`<span class="av" style="background:${AC[i%AC.length]}">${AV[i%AV.length]}</span>`};
function ui(){const a=A(),b=$a('#acbtn');if(b)b.innerHTML=a?`${av(a)}<span class="acn">${esc(a.name||'Mon compte')}</span>`:`<span class="av off">👤</span><span class="acn">Se connecter</span>`;
 const c=$a('#acdgb');if(c&&$a('#acdg').open)body()}
function body(){const a=A(),b=$a('#acdgb');
 if(!OK){b.innerHTML=`<p class="s">Les comptes en ligne demandent un projet Firebase gratuit (Google). Rien n'est encore configuré dans cette version.</p><ol class="s acl"><li>Va sur console.firebase.google.com, crée un projet.</li><li>Authentication → Sign-in method → active « E-mail/Mot de passe ».</li><li>Firestore Database → crée la base, puis onglet Règles : colle les règles données par Claude et publie.</li><li>Paramètres du projet → ajoute une application Web : copie <b>apiKey</b> et <b>projectId</b> dans <code>config.js</code> (champ <code>firebase</code>).</li></ol>`;return}
 if(a){b.innerHTML=`<div class="acme">${av(a)}<div><b>${esc(a.name||'')}</b><div class="s">${esc(a.email)}</div></div></div>
 <label class="s">Pseudo</label><input id="acname" maxlength="24" value="${esc(a.name||'')}">
 <label class="s">Avatar</label><div class="avg">${AV.map((e,i)=>`<button type="button" data-av="${i}" class="${(a.av||0)===i?'on':''}" style="background:${AC[i%AC.length]}">${e}</button>`).join('')}</div>
 <p class="s" id="acst"></p><div class="acts"><button type="button" class="go" id="acsave">Enregistrer</button><button type="button" class="sec" id="acsync">Synchroniser</button><button type="button" class="sec" id="aclogout">Se déconnecter</button></div>
 <p class="s">Likes, playlists, goûts, historique et réglages (thème, égaliseur) sont sauvegardés dans ton compte et retrouvés sur tes autres appareils. Les clés API ne sont pas envoyées.</p><button type="button" class="lnk" id="acdel">Supprimer mon compte</button>`;
  b.querySelectorAll('[data-av]').forEach(x=>x.onclick=()=>{a.av=+x.dataset.av;b.querySelectorAll('[data-av]').forEach(y=>y.classList.toggle('on',y===x))});
  $a('#acsave').onclick=async()=>{const n=$a('#acname').value.trim().slice(0,24)||a.name;a.name=n;save();ui();try{const t=await token();await req(`${IDT}update?key=${FB.apiKey}`,'POST',{idToken:t,displayName:n,returnSecureToken:false})}catch(e){}push(true);toast('Profil enregistré')};
  $a('#acsync').onclick=()=>sync(false);
  $a('#aclogout').onclick=async()=>{if(!confirm('Se déconnecter ? Tes données restent dans ton compte et seront effacées de cet appareil.'))return;await logout();body();toast('Déconnecté')};
  $a('#acdel').onclick=async()=>{if(!confirm('Supprimer définitivement ton compte et ses données en ligne ?'))return;try{await delAcct();body();toast('Compte supprimé')}catch(e){st(frErr(e))}};return}
 b.innerHTML=`<div class="actabs"><button type="button" data-m="in" class="on">Connexion</button><button type="button" data-m="up">Créer un compte</button></div>
 <div id="acpn" hidden><label class="s">Pseudo</label><input id="acpseudo" maxlength="24" autocomplete="nickname"></div>
 <label class="s">E-mail</label><input id="acmail" type="email" autocomplete="email"><label class="s">Mot de passe</label><input id="acpw" type="password" autocomplete="current-password" minlength="6">
 <p class="s" id="acst"></p><div class="acts"><button type="button" class="go" id="acgo">Se connecter</button><button type="button" class="lnk" id="acfg">Mot de passe oublié ?</button></div>
 <p class="s">Tes likes et playlists actuels seront ajoutés à ton compte.</p>`;
 let mode='in';const go=$a('#acgo');
 b.querySelectorAll('[data-m]').forEach(x=>x.onclick=()=>{mode=x.dataset.m;b.querySelectorAll('[data-m]').forEach(y=>y.classList.toggle('on',y===x));$a('#acpn').hidden=mode!=='up';go.textContent=mode==='up'?'Créer mon compte':'Se connecter';$a('#acfg').hidden=mode==='up'});
 const run=async()=>{const em=$a('#acmail').value.trim(),pw=$a('#acpw').value;if(!em||!pw){st('Saisis ton e-mail et ton mot de passe.');return}go.disabled=true;st('Connexion…');
  try{if(mode==='up'){const n=$a('#acpseudo').value.trim();if(!n){st('Choisis un pseudo.');go.disabled=false;return}await signUp(em,pw,n.slice(0,24))}else await signIn(em,pw);toast('Bienvenue '+(A().name||''));body()}catch(e){st(frErr(e));go.disabled=false}};
 go.onclick=run;b.querySelectorAll('input').forEach(i=>i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();run()}});
 $a('#acfg').onclick=async()=>{const em=$a('#acmail').value.trim();if(!em){st('Saisis d\'abord ton e-mail.');return}try{await reset(em);st('E-mail de réinitialisation envoyé (vérifie aussi les courriers indésirables).')}catch(e){st(frErr(e))}}}
function open(){const d=$a('#acdg');body();if(!d.open)d.showModal()}
window.acctOpen=open;
window.acctInit=()=>{const b=$a('#acbtn');if(b)b.onclick=open;const c=$a('#acclose');if(c)c.onclick=()=>$a('#acdg').close();const cb=$a('#acopen');if(cb)cb.onclick=()=>{$a('#dg').close&&$a('#dg').close();open()};ui();
 if(OK&&A()){setTimeout(()=>sync(false),2500);setInterval(()=>{if(A()&&!document.hidden)push(false)},25e3);document.addEventListener('visibilitychange',()=>{if(document.hidden)push(false);else if(A())sync(false)})}};
})();
