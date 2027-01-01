/* La pantalla de la tablet de casa. Pide a la base de datos una sola cosa, qué juego toca hoy, y le dice cómo fue. Nada más llega aquí.
   Aviso para la app que la abre: el título de la página pasa de «Zuzú» a «hecho» cuando se ha tocado un botón y ya está guardado. */
(()=>{'use strict';
const SB='https://yfunwszqwtrdozrvobut.supabase.co',SBK='sb_publishable_oLa-Vq5vLSCKklv4J6O9ag_ZXGvvk_I',J=window.Juegos,app=document.getElementById('app'),$=i=>document.getElementById(i);
const LS={g(k){try{return JSON.parse(localStorage.getItem('zuzu.'+k))}catch(e){return null}},s(k,v){try{localStorage.setItem('zuzu.'+k,JSON.stringify(v));return true}catch(e){return false}},x(k){try{localStorage.removeItem('zuzu.'+k)}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* el día de Zúrich, como la base de datos, aunque la tablet tenga otra zona */
const hoy=()=>{const p={};new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Zurich',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).forEach(x=>p[x.type]=x.value);return p.year+'-'+p.month+'-'+p.day};
async function rpc(f,b){const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(SB+'/rest/v1/rpc/'+f,{method:'POST',headers:{apikey:SBK,'Content-Type':'application/json'},body:JSON.stringify(b),signal:c.signal,cache:'no-store'});if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(t)}}

let jar,S,pend,ocupado=false,toque=false,avisa=null;
const calma=()=>!!LS.g('calma')||/[?&]calma\b/.test(location.search);
function marco(h){app.innerHTML='<div id="rec"></div><div id="jar"></div>'+h;if(jar)jar.quita();const d=hoy();jar=window.__jar=new window.Jardin($('jar'),{fecha:d,tipo:tipo(d),calma:calma()})}
const tipo=d=>window.Jardin.tipo(d,new Date().getHours());

/* con wifi manda el día de la base de datos, por si el reloj de la tablet está mal; sin wifi, el de la tablet */
let leido=-1e9;const dia=()=>S&&performance.now()-leido<150000?S.dia:hoy();

/* ---- código ---- */
function codigo(m){let c='',va=false;marco('<div id="cod"><p id="ms"></p><div class="l" id="le"></div><div class="t">'+'ABCDEFGHJKLMNPQRSTUVWXYZ'.split('').map(x=>'<button data-l="'+x+'">'+x+'</button>').join('')+'<button class="b" data-l="">Borrar</button></div></div>');
 const pon=t=>{$('ms').textContent=t;$('le').textContent=(c+'········').slice(0,8)};pon(m||'Pon el código de 8 letras');
 app.querySelector('.t').onclick=async e=>{const b=e.target.closest('button');if(!b||va)return;if(!b.dataset.l)c=c.slice(0,-1);else if(c.length<8)c+=b.dataset.l;pon('Pon el código de 8 letras');if(c.length<8)return;
  va=true;pon('Entrando…');let k=LS.g('kn');if(!k){k=btoa(String.fromCharCode.apply(null,crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');LS.s('kn',k)}
  try{const r=await rpc('tablet_entrar',{c,k});if(r.ok){LS.s('k',k);LS.x('kn');arranca();return}c='';pon('Ese código no vale. Pide uno nuevo si lleva más de 10 minutos.')}catch(x){const y=c;c=c.slice(0,-1);pon('Sin wifi. El código '+y+' sigue valiendo: pon otra vez la última letra.')}va=false}}

/* ---- juego ---- */
function monta(){marco('<div id="jue"></div><div id="bot"><button data-r="si">Le encantó</button><button data-r="ok">Pasó</button><button data-r="no">Aún no</button></div>');
 $('bot').onclick=e=>{const b=e.target.closest('button');if(!b||!S||S.dia!==dia())return;const r=actual()===b.dataset.r?'':b.dataset.r;pend={dia:S.dia,juego:S.juego,r,ts:new Date().toISOString()};LS.s('pend',pend);
  clearTimeout(avisa);avisa=null;document.title='Zuzú';toque=!!r;pinta();if(r==='si')jar.fiesta();sube()};pinta();mide()}
const actual=()=>pend&&S&&pend.dia===S.dia?pend.r:S?S.r:'';
function pinta(){if(!$('jue'))return;const d=dia(),bien=S&&S.dia===d&&J.por(S.juego),t=tipo(d);if(jar.o.fecha!==d||jar.o.tipo!==t||!!jar.o.amigo!==!!(bien&&bien.perro))jar.cambia({fecha:d,tipo:t,amigo:!!(bien&&bien.perro)});
 $('bot').hidden=!bien;if(!bien){$('jue').style.fontSize='26px';$('jue').innerHTML='<h1>'+(falla?'Sin wifi':'Un momento…')+'</h1>'+(falla?'<div>El juego de hoy sale en cuanto vuelva.</div>':'');return}
 const y=s=>esc(J.neutro(s)),a=actual();
 $('jue').innerHTML='<h1>'+y(bien.n)+(bien.papa?' · con papá':'')+'</h1><div><b>Necesitas: </b>'+y(bien.nec)+'</div><div></div>'+bien.pasos.map((p,i)=>'<div class="p"><b>'+(i+1)+'</b>'+y(p)+'</div>').join('')+'<div><b>Aprende: </b>'+y(bien.ap)+'</div><div><b class="r">Cuidado: </b>'+y(bien.ojo)+' Siempre contigo al lado.</div>';
 /* la letra más grande que quepa, nunca menos de 22 */
 const q=$('jue');let f=34;do q.style.fontSize=f+'px';while(q.scrollHeight>q.clientHeight&&--f>=22);
 $('bot').className=a?'x':'';$('bot').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.r===a))}
let falla=false;
async function sube(){if(ocupado)return;ocupado=true;const m=pend;
 try{const r=await rpc('tablet',{k:LS.g('k'),m:m||null});if(r.error==='acceso'){['k','s','pend'].forEach(LS.x);S=pend=null;codigo('Esta tablet ya no tiene acceso. Pon un código.');return}
  S=r;leido=performance.now();LS.s('s',S);falla=false;if(pend===m){pend=null;LS.x('pend')}pinta();
  /* guardado: deja ver la fiesta y avisa fuera */
  if(toque&&!pend){toque=false;avisa=setTimeout(()=>{document.title='hecho'},2800)}}
 catch(e){falla=true;pinta()}
 finally{ocupado=false;if(pend&&pend!==m)sube()}}

/* si la tablet no llega a 24 imágenes por segundo, el jardín se queda casi quieto y así se queda para siempre */
function mide(){if(calma())return;setTimeout(()=>{if(document.hidden)return setTimeout(mide,5000);let n=0,t0=performance.now();const f=t=>{n++;if(t-t0<3000)return requestAnimationFrame(f);if(document.hidden)return;if(n/(t-t0)*1000<24){LS.s('calma',1);jar.o.calma=true;jar.estado()}};requestAnimationFrame(f)},2500)}
function vuelve(){if(document.hidden||!LS.g('k')||!$('jue'))return;pinta();sube()}
function arranca(){S=LS.g('s');pend=LS.g('pend');monta();sube();if(!arranca.ya){arranca.ya=1;document.addEventListener('visibilitychange',vuelve);addEventListener('online',vuelve);setInterval(vuelve,60000)}}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{const ya=()=>r.waiting&&r.waiting.postMessage('skip');ya();r.addEventListener('updatefound',()=>{const w=r.installing;w&&w.addEventListener('statechange',ya)})}).catch(()=>{});/* la versión nueva entra la próxima vez que se abra */
LS.g('k')?arranca():codigo();
})();
