/* La pantalla de la tablet de casa: Zuzú juega con él (ensena.js). Aquí solo está la entrada con código.
   Aviso para la app que la abre: el título es «Zuzú» todo el rato, también dormida, y pasa a «hecho» al dejar pulsada dos segundos la ✕, que solo sale cuando Zuzú ya duerme. */
(()=>{'use strict';
const SB='https://yfunwszqwtrdozrvobut.supabase.co',SBK='sb_publishable_oLa-Vq5vLSCKklv4J6O9ag_ZXGvvk_I',app=document.getElementById('app'),$=i=>document.getElementById(i);
const LS={g(k){try{return JSON.parse(localStorage.getItem('zuzu.'+k))}catch(e){return null}},s(k,v){try{localStorage.setItem('zuzu.'+k,JSON.stringify(v));return true}catch(e){return false}},x(k){try{localStorage.removeItem('zuzu.'+k)}catch(e){}}};
/* el día de Zúrich, como la base de datos, aunque la tablet tenga otra zona */
const hoy=()=>{const p={};new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Zurich',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).forEach(x=>p[x.type]=x.value);return p.year+'-'+p.month+'-'+p.day};
async function rpc(f,b){const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(SB+'/rest/v1/rpc/'+f,{method:'POST',headers:{apikey:SBK,'Content-Type':'application/json'},body:JSON.stringify(b),signal:c.signal,cache:'no-store'});if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(t)}}

let jar;
const calma=()=>!!LS.g('calma')||/[?&]calma\b/.test(location.search);
function marco(h){app.innerHTML='<div id="rec"></div><div id="jar"></div>'+h;if(jar)jar.quita();const d=hoy();jar=window.__jar=new window.Jardin($('jar'),{fecha:d,tipo:tipo(d),calma:calma()})}
const tipo=d=>window.Jardin.tipo(d,new Date().getHours());

/* ---- código ---- */
function codigo(m){let c='',va=false;marco('<div id="cod"><p id="ms"></p><div class="l" id="le"></div><div class="t">'+'ABCDEFGHJKLMNPQRSTUVWXYZ'.split('').map(x=>'<button data-l="'+x+'">'+x+'</button>').join('')+'<button class="b" data-l="">Borrar</button></div></div>');
 const pon=t=>{$('ms').textContent=t;$('le').textContent=(c+'········').slice(0,8)};pon(m||'Pon el código de 8 letras');
 app.querySelector('.t').onclick=async e=>{const b=e.target.closest('button');if(!b||va)return;if(!b.dataset.l)c=c.slice(0,-1);else if(c.length<8)c+=b.dataset.l;pon('Pon el código de 8 letras');if(c.length<8)return;
  va=true;pon('Entrando…');let k=LS.g('kn');if(!k){k=btoa(String.fromCharCode.apply(null,crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');LS.s('kn',k)}
  try{const r=await rpc('tablet_entrar',{c,k});if(r.ok){LS.s('k',k);LS.x('kn');arranca();return}c='';pon('Ese código no vale. Pide uno nuevo si lleva más de 10 minutos.')}catch(x){const y=c;c=c.slice(0,-1);pon('Sin wifi. El código '+y+' sigue valiendo: pon otra vez la última letra.')}va=false}}

/* ---- Zuzú con él. El nombre llega de la base de datos, se usa y no se guarda ---- */
let en=null,N={nombre:'',voz:''};
function juega(espera){if(en)en.quita();if(jar){jar.quita();jar=null}const d=hoy();
 /* el texto no se ve: es para que la app de la tablet sepa que la página ya ha pintado (mira si hay letras) */
 app.innerHTML='<p id="pas">Zuzú juega contigo</p><div id="jg"></div><div id="rec"></div>';
 if(window.Sonido)window.Sonido.abre();
 en=window.__en=new window.Ensena($('jg'),{fecha:d,tipo:tipo(d),calma:calma(),arriba:60,tarde:true,espera:!!espera,nombre:N.nombre,voz:N.voz,alCalma:()=>LS.s('calma',1),sale:m=>{en=null;if(m==='x')document.title='hecho';else juega(true)}})}
/* lo único que pide: si sigue teniendo acceso y cómo se llama */
async function pide(){try{const r=await rpc('tablet',{k:LS.g('k'),m:{v:2}});if(r.error==='acceso'){LS.x('k');if(en){en.quita();en=null}codigo('Esta tablet ya no tiene acceso. Pon un código.');return}
  if(typeof r.nombre==='string'){N={nombre:r.nombre,voz:typeof r.voz==='string'?r.voz:''};if(en)Object.assign(en.o,N)}}catch(e){}}
function arranca(){['s','pend'].forEach(LS.x);juega();pide()}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{const ya=()=>r.waiting&&r.waiting.postMessage('skip');ya();r.addEventListener('updatefound',()=>{const w=r.installing;w&&w.addEventListener('statechange',ya)})}).catch(()=>{});/* la versión nueva entra la próxima vez que se abra */
/* si falta alguna pieza, vuelve el reloj: nunca una pantalla rota */
if(!window.Jardin||!window.Toca||!window.Ensena)document.title='hecho';else LS.g('k')?arranca():codigo();
})();
