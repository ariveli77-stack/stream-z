// Appliqué après « npx cap add android » : nom Stream'z, icône du logo, écran de démarrage sombre.
const fs=require('fs'),path=require('path');
const res=path.join('android','app','src','main','res');
const w=(f,c)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,c)};
// 1) Nom affiché (l'apostrophe doit être échappée dans strings.xml)
const sp=path.join(res,'values','strings.xml');
if(fs.existsSync(sp)){
  let x=fs.readFileSync(sp,'utf8');
  x=x.replace(/(<string name="app_name">)[^<]*(<\/string>)/,"$1Stream\\'z$2").replace(/(<string name="title_activity_main">)[^<]*(<\/string>)/,"$1Stream\\'z$2");
  fs.writeFileSync(sp,x);
}
// 2) Icônes (anciennes + adaptatives)
const src=path.join('resources','android');
for(const d of fs.readdirSync(src)){
  const out=path.join(res,d);fs.mkdirSync(out,{recursive:true});
  for(const f of fs.readdirSync(path.join(src,d))){
    for(const old of ['ic_launcher.webp','ic_launcher_round.webp']) if(f.replace('.png','.webp')===old) fs.rmSync(path.join(out,old),{force:true});
    fs.copyFileSync(path.join(src,d,f),path.join(out,f));
  }
}
w(path.join(res,'values','streamz_colors.xml'),'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="streamz_icon_bg">#0B0D12</color>\n</resources>\n');
const adaptive='<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/streamz_icon_bg"/>\n    <foreground android:drawable="@mipmap/ic_launcher_fg"/>\n</adaptive-icon>\n';
w(path.join(res,'mipmap-anydpi-v26','ic_launcher.xml'),adaptive);
w(path.join(res,'mipmap-anydpi-v26','ic_launcher_round.xml'),adaptive);
// 3) Écran de démarrage : fond sombre au lieu de l'image Capacitor
const st=path.join(res,'values','styles.xml');
if(fs.existsSync(st))fs.writeFileSync(st,fs.readFileSync(st,'utf8').replace(/@drawable\/splash/g,'@color/streamz_icon_bg'));

// 4) Code natif : lecture en arrière-plan, MediaSession (écran verrouillé, Now Bar Samsung), widgets, rafraîchissement adaptatif, PiP
const pkg='app.streams.player',jdir=path.join('android','app','src','main','java',...pkg.split('.'));
fs.mkdirSync(jdir,{recursive:true});
for(const f of fs.readdirSync(path.join('native','java')))fs.copyFileSync(path.join('native','java',f),path.join(jdir,f));
fs.cpSync(path.join('native','res'),res,{recursive:true});
const mf=path.join('android','app','src','main','AndroidManifest.xml');
if(fs.existsSync(mf)){let m=fs.readFileSync(mf,'utf8');
  if(!/supportsPictureInPicture/.test(m))m=m.replace(/<activity\b/,'<activity android:supportsPictureInPicture="true"');
  if(!/PlayService/.test(m)){
    const decl=
      '<service android:name=".PlayService" android:exported="false" android:foregroundServiceType="mediaPlayback"/>'+
      '<receiver android:name=".ControlReceiver" android:exported="false"/>'+
      [['WidgetSmall','widget_small_info'],['WidgetMedium','widget_medium_info'],['WidgetLarge','widget_large_info']].map(([c,x])=>
        '<receiver android:name=".'+c+'" android:exported="true"><intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE"/></intent-filter><meta-data android:name="android.appwidget.provider" android:resource="@xml/'+x+'"/></receiver>').join('');
    m=m.replace(/<\/application>/,decl+'</application>');
    ['FOREGROUND_SERVICE','FOREGROUND_SERVICE_MEDIA_PLAYBACK','POST_NOTIFICATIONS','WAKE_LOCK'].forEach(p=>{if(!m.includes('android.permission.'+p+'"'))m=m.replace(/<application\b/,'<uses-permission android:name="android.permission.'+p+'"/><application')})}
  fs.writeFileSync(mf,m)}
console.log("Stream'z : nom, icône, lecture en arrière-plan, widgets et écran de démarrage appliqués");
