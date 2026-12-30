/* Munkabeosztás – a GitHub oldalon fut (kerten kivul): beszédfelismerés (mikrofon) és push értesítés (OneSignal). */
(function(){
/* nagyítás tiltása (a GitHub oldal a legfelső oldal, ezért itt kell) */
try{var mv=document.querySelector('meta[name=viewport]');if(mv)mv.setAttribute('content','width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover');
['gesturestart','gesturechange','gestureend'].forEach(function(ev){document.addEventListener(ev,function(e){e.preventDefault()},{passive:false})});
document.addEventListener('touchmove',function(e){if((e.touches&&e.touches.length>1)||(e.scale&&e.scale!==1))e.preventDefault()},{passive:false})}catch(e){}
/* betöltőképernyő: azonnal látszik, amíg az alkalmazás nem jelzi, hogy kész */
var splashEl=null,splashTx=null;
function splashOff(){if(splashEl){splashEl.remove();splashEl=null}}
try{
  splashEl=document.createElement('div');splashEl.setAttribute('role','status');
  splashEl.style.cssText='position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;background:linear-gradient(160deg,#0a2463,#1456d6 60%,#2e90f5);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Figtree,system-ui,sans-serif';
  splashEl.innerHTML='<div style="width:96px;height:96px;border-radius:28px;background:#fff;display:flex;align-items:center;justify-content:center"><svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#1456d6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M8 15l3 3 5-5"/></svg></div><div style="font-size:28px;font-weight:800;margin-top:18px">Munkabeosztás</div><div style="font-size:15px;opacity:.85">2027</div><div style="width:200px;height:8px;border-radius:9px;background:rgba(255,255,255,.25);margin-top:44px;overflow:hidden"><div data-b style="width:8%;height:100%;border-radius:9px;background:#fff;transition:width 6s cubic-bezier(.15,.7,.3,1)"></div></div><div data-t style="font-size:14px;font-weight:600;margin-top:16px">Kapcsolódás…</div>';
  (document.body||document.documentElement).appendChild(splashEl);
  setTimeout(function(){if(splashEl)splashEl.querySelector('[data-b]').style.width='55%'},60);
  var hook=function(){var f=document.querySelector('iframe');if(f)f.addEventListener('load',function(){setTimeout(splashOff,9000)})};
  if(document.querySelector('iframe'))hook();else document.addEventListener('DOMContentLoaded',hook);
  setTimeout(splashOff,14000);
}catch(e){}
function splashStage(){if(!splashEl)return;splashEl.querySelector('[data-t]').textContent='Beosztás letöltése…';splashEl.querySelector('[data-b]').style.width='88%'}
var SR=window.SpeechRecognition||window.webkitSpeechRecognition,rec=null,src=null,tgt='*';
var OS_APP='2818bdef-152d-48d4-bd3f-8f060c03e385',osP=null;
function okOrigin(o){
  if(o==='null')return true;
  try{var h=new URL(o).hostname;return h==='script.google.com'||/\.googleusercontent\.com$/.test(h)||h==='googleusercontent.com'}catch(e){return false}
}
var HV='c9',osRef=null;
/* készülék adatok (típus, rendszer) az alkalmazás Eszközök oldalához */
function devInfo(){
  var u=navigator.userAgent||'',m;
  if(/iPhone|iPad/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1)){var v=/Version\/(\d+(\.\d+)?)/.exec(u),o=/ OS (\d+)_/.exec(u);
    return Promise.resolve({md:/iPhone/.test(u)?'iPhone':'iPad',os:v?'iOS '+v[1]:o&&+o[1]<18?'iOS '+o[1]:''})}
  if(/Android/.test(u)){m=/Android (\d+)[^;)]*; ?([^;)]+)/.exec(u);var k=m&&m[2].trim()!=='K';var base={md:k?m[2].replace(/ Build.*/,'').trim():'',os:k?'Android '+m[1]:''};
    var ud=navigator.userAgentData;if(!ud||!ud.getHighEntropyValues)return Promise.resolve(base);
    return ud.getHighEntropyValues(['model','platformVersion']).then(function(x){var pv=parseInt(x.platformVersion,10);return {md:x.model||base.md,os:pv?'Android '+pv:base.os}},function(){return base})}
  return Promise.resolve(/Windows/.test(u)?{md:'Windows gép',os:'Windows'}:/Mac/.test(u)?{md:'Mac',os:'macOS'}:{md:'',os:''});
}
/* csak a saját beágyazott alkalmazásunk kérheti le vagy írhatja az eszközazonosítót */
function ownFrame(w){try{var f=document.querySelector('iframe');if(!f)return false;for(var i=0;i<6&&w;i++){if(w===f.contentWindow)return true;if(w.parent===w)break;w=w.parent}}catch(e){}return false}
function send(m){try{if(m&&m.bs27==='push-st'){m.ver=HV;try{if(osRef&&osRef.User.PushSubscription.id)m.sid=String(osRef.User.PushSubscription.id)}catch(x){}}if(src)src.postMessage(m,tgt)}catch(e){}}
function tmo(p,ms,what){return new Promise(function(res,rej){var t=setTimeout(function(){rej(new Error(what+' – nem érkezett válasz'))},ms);Promise.resolve(p).then(function(v){clearTimeout(t);res(v)},function(e){clearTimeout(t);rej(e)})})}

/* ---------- push értesítés ---------- */
function pushOk(){return !!(window.isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window)}
function lsGet(k){try{return localStorage.getItem(k)||''}catch(e){return ''}}
function lsSet(k,v){try{if(v)localStorage.setItem(k,v);else localStorage.removeItem(k)}catch(e){}}
var osScript=false,osLast='';
function errTxt(e){return String(e&&e.message||e||'').slice(0,90)}
/* push javítása: a régi feliratkozás és a OneSignal adatainak törlése (a meghívó kód megmarad), utána új feliratkozás */
var fixing=null,fixRes=null;
function fixWipe(){
  var dir=location.pathname.replace(/[^\/]*$/,'');
  [window.localStorage,window.sessionStorage].forEach(function(st){try{Object.keys(st).forEach(function(k){if(/^(onesignal|os_|isoptedout|isPushNotificationsEnabled)/i.test(k))st.removeItem(k)})}catch(e){}});
  var sw=navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.filter(function(r){return r.scope.indexOf(location.origin+dir)===0}).map(function(r){
    return r.pushManager.getSubscription().then(function(s){return s?s.unsubscribe():0}).catch(function(){}).then(function(){return r.unregister()}).catch(function(){})}))});
  return sw.catch(function(){}).then(function(){return new Promise(function(res){try{var q=indexedDB.deleteDatabase('ONE_SIGNAL_SDK_DB');q.onsuccess=q.onerror=q.onblocked=function(){res()}}catch(e){res()}setTimeout(res,3000)})});
}
function fixDeliver(){if(fixRes&&src){send(fixRes);fixRes=null}}
function fixRun(){
  var pid=lsGet('bs27pid');
  return tmo(fixWipe(),8000,'Törlés').catch(function(){}).then(function(){
    return osStart().then(function(OS){
      if(pid){try{OS.login(pid)}catch(e){}}
      if(Notification.permission!=='granted')return {st:Notification.permission==='denied'?'denied':'off'};
      return tmo(OS.User.PushSubscription.optIn(),8000,'Feliratkozás').then(function(){
        return new Promise(function(res){var n=0;(function w(){var st=status(OS);if(st==='on'||++n>24)res({st:st});else setTimeout(w,500)})()});
      });
    });
  }).then(function(r){return r},function(e){return {st:'err',msg:errTxt(e)}}).then(function(r){
    fixRes={bs27:'push-fixed',st:r.st,msg:r.msg||''};fixDeliver();
  });
}
function osInit(){return fixing?fixing.then(osStart):osStart()}
function osStart(){
  if(osP)return osP;
  var mine=osP=new Promise(function(res0,rej0){
    var done=false,stage='SDK letöltés';
    var tm=setTimeout(function(){if(done)return;done=true;osP=null;rej0(new Error('Az értesítési SDK nem indult el ('+stage+'). Ellenőrizd az OneSignalSDKWorker.js fájlt a GitHubon.'))},8000);
    var res=function(v){osRef=v;if(done)return;done=true;clearTimeout(tm);res0(v)};
    var rej=function(e){if(done)return;done=true;clearTimeout(tm);rej0(e)};
    window.OneSignalDeferred=window.OneSignalDeferred||[];
    if(!osScript){
      osScript=true;
      var sc=document.createElement('script');sc.src='https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';sc.defer=true;
      sc.onerror=function(){osScript=false;osP=null;rej(new Error('Az értesítési szolgáltatás nem érhető el'))};
      document.head.appendChild(sc);
    }
    window.OneSignalDeferred.push(function(OneSignal){
      stage='SDK indítás';
      Promise.resolve().then(function(){return OneSignal.init({appId:OS_APP,serviceWorkerPath:location.pathname.replace(/[^\/]*$/,'')+'OneSignalSDKWorker.js',serviceWorkerParam:{scope:location.pathname.replace(/[^\/]*$/,'')},notifyButton:{enable:false},allowLocalhostAsSecureOrigin:true})})
        .then(function(){res(OneSignal)},function(e){
          /* ha már fut az SDK (korábbi hívásból), az nem hiba */
          if(/already initialized/i.test(errTxt(e))){res(OneSignal);return}
          osLast=errTxt(e);osP=null;rej(e)});
    });
  });
  return mine;
}
function diag(){
  var o=['perm='+(window.Notification?Notification.permission:'-')];
  var fin=function(){send({bs27:'push-dg',dg:o.join(' · ')})};
  var p=osP?osP.then(function(OS){try{var ps=OS.User.PushSubscription;o.push('opt='+ps.optedIn);o.push('id='+(ps.id?String(ps.id).slice(0,8):'nincs'));o.push('token='+(ps.token?'van':'nincs'))}catch(e){o.push('sdk?')}try{o.push('oid='+(OS.User.onesignalId?'van':'nincs'));o.push('ext='+(OS.User.externalId||'nincs'))}catch(e){}},function(e){o.push('init: '+errTxt(e))}):Promise.resolve(o.push('sdk nincs indítva'));
  var q=(navigator.serviceWorker&&navigator.serviceWorker.getRegistrations)?navigator.serviceWorker.getRegistrations().then(function(rs){o.push('sw='+rs.length+(rs.length?' ('+rs.map(function(x){return (x.active?'aktív':x.installing?'telepít':x.waiting?'vár':'?')+' '+x.scope.replace(/^https?:\/\/[^\/]+/,'')}).join(', ')+')':''))},function(e){o.push('sw hiba')}):Promise.resolve(o.push('sw nincs'));
  Promise.all([p,q]).then(fin,fin);
  setTimeout(fin,6000);
}
function status(OS){
  if(Notification.permission==='denied')return 'denied';
  var on=false;try{on=Notification.permission==='granted'&&!!OS.User.PushSubscription.optedIn&&!!OS.User.PushSubscription.id&&!!OS.User.PushSubscription.token}catch(e){}
  return on?'on':'off';
}
function ask(cb){
  /* ha a telefon nem engedi a kerelmet a hatterbol, egy sajat gombbal kerjuk (valodi koppintas kell hozza) */
  var old=document.getElementById('bsAsk');if(old)old.remove();
  var d=document.createElement('div');d.id='bsAsk';
  d.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:2147483647;background:#0b2d6b;color:#fff;border-radius:14px;padding:14px;font:600 15px system-ui,sans-serif;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.35)';
  d.innerHTML='Az értesítések bekapcsolásához koppints ide:<br><button style="margin-top:10px;font:inherit;padding:12px 20px;border:0;border-radius:10px;background:#fff;color:#0b2d6b">Értesítések engedélyezése</button>';
  d.querySelector('button').onclick=function(){d.remove();cb()};
  document.body.appendChild(d);
}
function pushOn(OS,pid){
  var fin=function(){
    if(Notification.permission==='denied'){send({bs27:'push-st',st:'denied'});return}
    if(Notification.permission!=='granted'){send({bs27:'push-st',st:'off'});return}
    tmo(OS.User.PushSubscription.optIn(),8000,'Feliratkozás').then(function(){send({bs27:'push-st',st:status(OS)})},function(e){send({bs27:'push-st',st:'err',msg:errTxt(e)})});
  };
  var req=function(){tmo(OS.Notifications.requestPermission(),20000,'Engedélykérés').then(fin,function(e){send({bs27:'push-st',st:'err',msg:errTxt(e)})})};
  if(pid){lsSet('bs27pid',pid);try{OS.login(pid)}catch(e){}}
  if(Notification.permission==='default'){
    var shown=false,t0=Date.now();
    var t=setTimeout(function(){if(!shown&&Notification.permission==='default')ask(req)},2500);
    /* ha a kerés azonnal, ablak nélkül visszatér (a telefon háttérből nem engedi), saját gombot mutatunk */
    var after=function(){shown=true;clearTimeout(t);if(Notification.permission==='default'&&Date.now()-t0<500)ask(req);else fin()};
    Promise.resolve(OS.Notifications.requestPermission()).then(after,after);
  }else fin();
}
function pushMsg(d){
  if(!pushOk()){send({bs27:'push-st',st:'unsupported'});return}
  var pid=/^[A-Za-z0-9_\-]{2,60}$/.test(String(d.pid||''))?String(d.pid):'';
  if(d.bs27==='push-id'){
    if(pid)lsSet('bs27pid',pid);
    if(Notification.permission==='granted')osInit().then(function(OS){if(pid)OS.login(pid)}).catch(function(){});
    return;
  }
  if(d.bs27==='push-fix'){
    if(pid)lsSet('bs27pid',pid);
    if(Notification.permission==='denied'){send({bs27:'push-st',st:'denied'});return}
    lsSet('bs27fix',String(Date.now()));
    if(lsGet('bs27fix')){try{location.reload()}catch(x){}}else send({bs27:'push-st',st:'err',msg:'a böngésző nem enged tárolni'});
    return;
  }
  if(d.bs27==='push-dg'){diag();return}
  if(d.bs27==='push-q'){
    if(pid)lsSet('bs27pid',pid);
    if(Notification.permission==='denied'){send({bs27:'push-st',st:'denied'});return}
    if(Notification.permission!=='granted'){send({bs27:'push-st',st:'off'});return}
    osInit().then(function(OS){if(pid)OS.login(pid);send({bs27:'push-st',st:status(OS)})},function(e){send({bs27:'push-st',st:'err',msg:errTxt(e)})});
    return;
  }
  if(d.bs27==='push-on'){
    osInit().then(function(OS){pushOn(OS,pid||lsGet('bs27pid'))},function(e){send({bs27:'push-st',st:'err',msg:errTxt(e)})});
    return;
  }
  if(d.bs27==='push-off'){
    osInit().then(function(OS){return tmo(OS.User.PushSubscription.optOut(),8000,'Kikapcsolás')}).then(function(){send({bs27:'push-st',st:'off'})},function(e){send({bs27:'push-st',st:'err',msg:errTxt(e)})});
  }
}
/* javítás kérése után az újratöltött oldal végzi el a munkát, még az SDK betöltése előtt */
try{var fx=+lsGet('bs27fix')||0;if(fx){lsSet('bs27fix','');if(pushOk()&&Date.now()-fx<120000){fixing=fixRun();fixing.then(function(){fixing=null})}}}catch(e){}
/* indulaskor: ha mar be van kapcsolva, a személy azonosítóját újra összekötjük az eszközzel */
try{if(pushOk()&&Notification.permission==='granted'&&lsGet('bs27pid')){window.addEventListener('load',function(){osInit().then(function(OS){OS.login(lsGet('bs27pid'))}).catch(function(){})})}}catch(e){}

window.addEventListener('message',function(e){
  var d=e.data;
  if(!d||typeof d!=='object'||!d.bs27||!okOrigin(e.origin))return;
  if(d.bs27==='ready'){splashOff();return}
  if(d.bs27==='stage'){splashStage();return}
  src=e.source;tgt=(e.origin==='null')?'*':e.origin;
  fixDeliver();
  if(d.bs27==='id-get'||d.bs27==='id-set'||d.bs27==='id-del'||d.bs27==='dev-q'){
    if(!ownFrame(e.source))return;
    if(d.bs27==='id-get')send({bs27:'id',uid:lsGet('bs27uidbak')});
    else if(d.bs27==='id-set'){if(/^[A-Za-z0-9]{8,40}$/.test(String(d.uid||'')))lsSet('bs27uidbak',String(d.uid))}
    else if(d.bs27==='id-del')lsSet('bs27uidbak','');
    else{var w=e.source,t=tgt;devInfo().then(function(x){try{w.postMessage({bs27:'dev',md:String(x.md).slice(0,30),os:x.os},t)}catch(z){}})}
    return;
  }
  if(d.bs27==='ping'){send({bs27:'pong',sr:!!SR});return}
  if(d.bs27==='reload'){try{location.reload()}catch(x){}return}
  if(String(d.bs27).indexOf('push-')===0){pushMsg(d);return}
  if(d.bs27==='vm-stop'){try{if(rec)rec.stop()}catch(x){}return}
  if(d.bs27==='vm-start'){
    if(!SR){send({bs27:'vm-err',error:'unsupported'});send({bs27:'vm-end'});return}
    try{if(rec)rec.abort()}catch(x){}
    var r=new SR(),had=false;rec=r;
    r.lang='hu-HU';r.interimResults=true;r.continuous=false;
    r.onresult=function(ev){var t='';for(var i=0;i<ev.results.length;i++)t+=ev.results[i][0].transcript;had=true;send({bs27:'vm-res',text:t})};
    r.onerror=function(ev){had=true;send({bs27:'vm-err',error:ev.error})};
    r.onend=function(){if(rec===r)rec=null;send({bs27:'vm-end'})};
    try{r.start()}catch(x){rec=null;send({bs27:'vm-err',error:'start'});send({bs27:'vm-end'})}
  }
});
})();


