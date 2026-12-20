/* Munkabeosztás – beszédfelismerés a GitHub oldalon (kerten kivul fut, ezert a Chrome megkerdezi a mikrofont). */
(function(){
var SR=window.SpeechRecognition||window.webkitSpeechRecognition,rec=null,src=null,tgt='*';
function okOrigin(o){
  if(o==='null')return true;
  try{var h=new URL(o).hostname;return h==='script.google.com'||/\.googleusercontent\.com$/.test(h)||h==='googleusercontent.com'}catch(e){return false}
}
function send(m){try{if(src)src.postMessage(m,tgt)}catch(e){}}
window.addEventListener('message',function(e){
  var d=e.data;
  if(!d||typeof d!=='object'||!d.bs27||!okOrigin(e.origin))return;
  src=e.source;tgt=(e.origin==='null')?'*':e.origin;
  if(d.bs27==='ping'){send({bs27:'pong',sr:!!SR});return}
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
