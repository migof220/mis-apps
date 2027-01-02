/* Los sonidos de Zuzú, hechos en el momento con Web Audio: aquí no hay ninguna grabación ni nada copiado.
   Todo pasa por el mismo camino: grupo -> sin agudos -> tope (limitador) -> volumen máximo. Cada sonido entra y sale suave.
   .abre() va SIEMPRE dentro de un toque del adulto · .calla() corta lo que suena · .cierra() lo apaga todo.
   .voz(texto,v,{si,no}) usa la voz en español del móvil; si no hay o no arranca, llama a no().
   .vela(true|false) evita que se apague la pantalla. Vale también para el motor de la tablet (Chromium 76). */
(function(){'use strict';
const MAX=.42,A=window.AudioContext||window.webkitAudioContext,H=window.speechSynthesis,ua=navigator.userAgent,
 IOS=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let c=null,sal=null,bus=null,n=0,ult=0,mala=0,tk=0,us=null,t0=0,cl=null;
/* sin un toque, el motor no deja sonar: lo de ese rato se tira, para que no salga todo de golpe después */
const mudo=()=>!!c&&c.state!=='running'&&performance.now()-t0>800;
function abre(){cierra();
 /* en el iPhone, sonido de «reproducción»: así suena aunque esté en silencio (iOS 16.4 o más) */
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
 if(A)try{c=new A();const p=c.resume&&c.resume();if(p&&p.catch)p.catch(()=>{});
  const t=c.createDynamicsCompressor();t.threshold.value=-10;t.knee.value=8;t.ratio.value=16;t.attack.value=.004;t.release.value=.2;
  const g=c.createBiquadFilter();g.type='lowpass';g.frequency.value=3200;g.Q.value=.3;sal=c.createGain();sal.gain.value=MAX;g.connect(t);t.connect(sal);sal.connect(c.destination);abre.g=g;abre.t=t;t0=performance.now();grupo()}catch(e){c=null}
 mala=0;/* el iPhone solo deja hablar si la primera vez es dentro de un toque */
 if(H&&window.SpeechSynthesisUtterance)try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;H.speak(u)}catch(e){}}
function grupo(){bus=c.createGain();bus.gain.value=1;bus.connect(abre.g);n=0}
function calla(){tk++;us=null;corta();if(H)try{if(H.speaking||H.pending)H.cancel()}catch(e){}
 if(c&&bus){const b=bus,t=c.currentTime;b.gain.setValueAtTime(1,t);b.gain.linearRampToValueAtTime(0,t+.05);setTimeout(()=>b.disconnect(),120);grupo()}}
function cierra(){tk++;us=cl=null;if(H)try{H.cancel()}catch(e){}
 if(navigator.vibrate)try{navigator.vibrate(0)}catch(e){}
 if(c){try{sal.disconnect();const p=c.close();if(p&&p.catch)p.catch(()=>{})}catch(e){}c=sal=bus=null}
 try{if(navigator.audioSession)navigator.audioSession.type='auto'}catch(e){}}

/* la voz propia (voz.js), para donde no se puede hablar. Solo una frase a la vez */
const hechas={};
function corta(){if(cl&&c){const x=cl,t=c.currentTime;cl=null;try{x.g.gain.setValueAtTime(x.v,t);x.g.gain.linearRampToValueAtTime(0,t+.05);x.l.forEach(s=>s.stop(t+.06))}catch(e){}}}
/* pre: el nombre dicho por Zuzú, en mp3; llega de la base de datos y solo está en memoria */
const abrelo=(b,f)=>{if(hechas[b])return f(hechas[b]);try{const a=atob(b),u=new Uint8Array(a.length);for(let i=0;i<a.length;i++)u[i]=a.charCodeAt(i);const p=c.decodeAudioData(u.buffer,x=>{hechas[b]=x;f(x)},()=>f(null));if(p&&p.catch)p.catch(()=>{})}catch(e){f(null)}};
function clip(k,v,pre){const b=window.VOZ&&window.VOZ[k];if(!c||!b||mudo())return false;const yo=++tk,q=c;corta();v=v||.8;
 const ya=(x,y)=>{if(!x||yo!==tk||q!==c||mudo())return;const g=c.createGain(),l=[],t=c.currentTime+.01;g.gain.value=v;g.connect(abre.t);let en=t;for(const z of[y,x])if(z){const s=c.createBufferSource();s.buffer=z;s.connect(g);s.start(en);en+=z.duration+.06;l.push(s)}cl={l,g,v,fin:en}};
 abrelo(b,x=>pre?abrelo(pre,y=>ya(x,y)):ya(x));return true}
/* una voz: onda, recorrido de tono [[seg,hz]...], volumen, duración, ataque, caída y filtros */
function son(o){if(!c||n>=8||mudo())return;const t=c.currentTime+(o.en||0)+.01,g=c.createGain(),x=c.createOscillator(),d=o.d,a=Math.max(.015,o.a||.03),s=Math.max(.06,o.s||.15);
 x.type=o.w||'sine';o.f.forEach((p,i)=>i?x.frequency.linearRampToValueAtTime(p[1],t+p[0]):x.frequency.setValueAtTime(p[1],t));
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.v,t+a);if(o.cae)g.gain.linearRampToValueAtTime(.0001,t+d);else{g.gain.setValueAtTime(o.v,t+Math.max(a,d-s));g.gain.linearRampToValueAtTime(0,t+d)}
 let y=x;if(o.lp){const q=c.createBiquadFilter();q.type='lowpass';q.Q.value=o.q||1;o.lp.forEach((p,i)=>i?q.frequency.linearRampToValueAtTime(p[1],t+p[0]):q.frequency.setValueAtTime(p[1],t));y.connect(q);y=q}
 let l=null;if(o.tr){l=c.createOscillator();const m=c.createGain(),k=c.createGain();l.frequency.value=o.tr;k.gain.value=.3;m.gain.value=.7;l.connect(k);k.connect(m.gain);y.connect(m);y=m;l.start(t);l.stop(t+d+.05)}
 y.connect(g);g.connect(bus);const b=bus;n++;x.onended=()=>{if(b===bus)n--;g.disconnect()};x.start(t);x.stop(t+d+.05)}

const ESC=[262,294,330,392,440,523,587,659,784];/* escala de cinco notas: suenan bien en cualquier orden */
const S={
 nota(p,v){const t=performance.now();if(t-ult<85)return false;ult=t;const f=ESC[Math.max(0,Math.min(8,Math.floor(p*9)))];son({f:[[0,f]],v:.34*(v||1),d:1,a:.03,cae:1});son({f:[[0,f*2]],v:.07*(v||1),d:.6,a:.03,cae:1});return true},
 zumba(v,d){d=d||1.2;son({w:'sawtooth',f:[[0,175],[d*.3,205],[d*.6,180],[d,200]],lp:[[0,900],[d*.5,1700],[d,900]],v:.5*v,d,a:.15,s:.3,tr:23});return d},
 llama(v){son({w:'triangle',f:[[0,587],[.12,659]],v:.55*v,d:.38,a:.04,s:.15});son({w:'triangle',f:[[0,540],[.1,523]],v:.55*v,d:.6,a:.04,s:.3,en:.42});return 1.05},
 alegre(){[392,523,659,784].forEach((f,i)=>{son({w:'triangle',f:[[0,f]],v:.42,d:.5,a:.03,cae:1,en:i*.16})});son({w:'triangle',f:[[0,659]],v:.3,d:1,a:.05,cae:1,en:.7});son({w:'triangle',f:[[0,784]],v:.3,d:1,a:.05,cae:1,en:.7});return 1.7},
 guau(){for(const e of[0,.42])son({w:'sawtooth',f:[[0,210],[.05,330],[.2,170]],lp:[[0,500],[.07,1500],[.2,500]],q:3,v:.5,d:.24,a:.03,s:.12,en:e});return .7},
 miau(){son({w:'sawtooth',f:[[0,430],[.25,640],[.85,360]],lp:[[0,700],[.3,2000],[.85,800]],q:4,v:.34,d:.9,a:.09,s:.3});return .95},
 mu(){son({w:'sawtooth',f:[[0,140],[.3,165],[1.2,130]],lp:[[0,350],[.4,800],[1.2,450]],q:3,v:.6,d:1.25,a:.14,s:.4});return 1.3},
 muac(){son({f:[[0,300],[.14,820]],v:.4,d:.18,a:.05,s:.08});son({w:'triangle',f:[[0,523],[.2,659]],v:.25,d:.5,a:.05,s:.3,en:.28});return .8},
 canta(k){for(let i=0;i<k;i++)son({w:'triangle',f:[[0,i%2?523:440],[.18,i%2?494:466]],v:.45,d:.3,a:.04,s:.14,en:i*.32});return k*.32},
 bosteza(){son({w:'triangle',f:[[0,400],[.5,560],[1.5,240]],lp:[[0,700],[.5,1400],[1.5,500]],v:.35,d:1.6,a:.25,s:.6});[392,330,294,262].forEach((f,i)=>son({f:[[0,f]],v:.26-.04*i,d:1.5,a:.1,cae:1,en:2+i*1}));return 7}
};
/* la voz: española de España si la hay, guardada en el móvil mejor que de internet, y nunca las de broma del iPhone */
function voces(){if(!H||!window.SpeechSynthesisUtterance)return null;let l=[];try{l=H.getVoices()||[]}catch(e){}
 const p=v=>(/^es[-_]ES/i.test(v.lang)?4:0)+(v.localService?2:0)-(/eddy|flo|grandm|grandp|reed|rocko|sandy|shelley/i.test(v.name)?5:0);
 return Array.from(l).filter(v=>/^es([-_]|$)/i.test(v.lang)).sort((a,b)=>p(b)-p(a))[0]||null}
function voz(txt,v,o){const x=voces(),yo=++tk;if(!x||mala>1)return o.no();let ya=false,pe;const u=us=new SpeechSynthesisUtterance(txt);u.voice=x;u.lang=x.lang.replace('_','-');u.rate=.8;u.pitch=1.2;u.volume=Math.min(.85,v);
 const mal=()=>{clearTimeout(pe);if(ya||yo!==tk)return;ya=true;mala++;try{H.cancel()}catch(e){}o.no()};
 u.onstart=()=>{if(yo!==tk)return;ya=true;mala=0;clearTimeout(pe);o.si&&o.si()};u.onerror=mal;pe=setTimeout(mal,1500);
 const di=()=>{if(yo!==tk)return clearTimeout(pe);try{H.speak(u)}catch(e){mal()}};H.speaking||H.pending?(H.cancel(),setTimeout(di,80)):di()}
if(H)try{H.getVoices();H.addEventListener&&H.addEventListener('voiceschanged',()=>{})}catch(e){}

/* pantalla encendida. Los iPhone anteriores a 18.4 no lo hacen bien con el icono: ahí, un vídeo negro y mudo de 2 minutos y medio, hecho por nosotros */
let wl=null,quiere=false,vi=null,bl=null;
const vm=ua.match(/(?:OS |Version\/)(\d+)[_.](\d+)/),viejo=IOS&&(!navigator.wakeLock||!vm||+vm[1]*100+ +vm[2]<1804);
function prepara(){if(viejo&&!bl){bl='-';fetch('despierta.mp4').then(r=>r.blob()).then(b=>{bl=URL.createObjectURL(new Blob([b],{type:'video/mp4'}))}).catch(()=>{bl=null})}}
function vela(si){quiere=si;if(!si){if(wl)wl.release().catch(()=>{});wl=null;if(vi){vi.pause();vi.remove();vi=null}return}
 if(viejo){if(bl&&bl!=='-'&&!vi){vi=document.createElement('video');vi.setAttribute('playsinline','');vi.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none';vi.src=bl;document.body.append(vi);const p=vi.play();if(p&&p.catch)p.catch(()=>{})}return}
 if(navigator.wakeLock&&!wl)navigator.wakeLock.request('screen').then(w=>{if(!quiere||wl)w.release().catch(()=>{});else wl=w}).catch(()=>{})}
S.son=son;S.hablando=()=>!!cl&&!!c&&c.currentTime<cl.fin;S.clip=clip;S.mudo=mudo;S.parado=()=>!!c&&c.state!=='running';S.despierta=()=>{if(c&&c.state!=='running'&&c.resume){const p=c.resume();if(p&&p.catch)p.catch(()=>{})}};S.abre=abre;S.calla=calla;S.cierra=cierra;S.voz=voz;S.hayVoz=()=>!!voces()&&mala<2;S.vela=vela;S.prepara=prepara;S.ios=IOS;S.vivo=()=>!!c;
window.Sonido=S})();
