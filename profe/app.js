(()=>{'use strict';
const SB='https://yfunwszqwtrdozrvobut.supabase.co',SBK='sb_publishable_oLa-Vq5vLSCKklv4J6O9ag_ZXGvvk_I',J=window.Juegos,app=document.getElementById('app'),$=i=>document.getElementById(i);
const LS={g(k,d=null){try{const v=localStorage.getItem('profe.'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},s(k,v){try{localStorage.setItem('profe.'+k,JSON.stringify(v));return true}catch(e){return false}},x(k){try{localStorage.removeItem('profe.'+k)}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],DIA=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
const hoy=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const corta=d=>{const[y,m,x]=d.split('-');return`${+x} ${MES[m-1].slice(0,3)}${y===hoy().slice(0,4)?'':' '+y}`};
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),ICONO=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;

async function rpc(f,b){const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(`${SB}/rest/v1/rpc/${f}`,{method:'POST',headers:{apikey:SBK,'Content-Type':'application/json'},body:JSON.stringify(b),signal:c.signal,cache:'no-store'});if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(t)}}

/* ---- entrar: el enlace (#i=…) solo se gasta al abrir el icono. En Safari, WhatsApp o Chrome solo enseña cómo ponerlo ---- */
const saca=s=>{const m=String(s||'').trim().match(/(?:#i=|^)([\w-]{40,80})$/);return m?m[1]:''};
function caja(h){app.innerHTML=`<div class="en">${h}</div>`}
function pega(m){caja(`<img class="ic" src="icon-192.png" alt=""><h1>${m}</h1><p>Pega aquí tu enlace.</p><input id="pg" type="text" aria-label="Tu enlace" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="p" id="pb">Entrar</button>`);
 $('pb').onclick=()=>{const i=saca($('pg').value);i?entra(i):$('pg').focus()}}
function instala(i){LS.s('i',i);let pr=null;
 caja(`<img class="ic" src="icon-192.png" alt=""><h1>Pon el icono y entra desde él</h1>${IOS?'<ol><li>Si esto no es Safari, ábrelo en Safari.</li><li>Toca Compartir (está abajo, o dentro de los tres puntos).</li><li>Toca «Añadir a pantalla de inicio» y luego «Añadir». Si sale «Abrir como app web», déjalo encendido.</li><li>Cierra Safari y abre el icono de Zuzú.</li></ol>':'<ol><li>Toca «Instalar». Si no hace nada, abre el menú de Chrome y toca «Añadir a pantalla de inicio».</li><li>Abre el icono de Zuzú.</li></ol><button class="p" id="ins">Instalar</button><button class="s" id="aqui">Entrar aquí, sin icono</button>'}`);
 if(IOS)return;
 const l=document.createElement('link');l.rel='manifest';l.href='manifest.json';document.head.append(l);
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();pr=e});$('ins').onclick=()=>{if(pr)pr.prompt()};$('aqui').onclick=()=>entra(i)}
async function entra(i){let k=LS.g('kn');if(!k){k=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');if(!LS.s('kn',k))return caja('<h1>El móvil no deja guardar datos</h1><p>Quita la navegación privada y vuelve a probar. El enlace no se ha gastado.</p>')}
 caja('<h1>Entrando…</h1>');let r;
 try{r=await rpc('entrar',{i,k})}catch(e){caja('<h1>Sin conexión</h1><p>El enlace sigue valiendo.</p><button class="p" id="re">Reintentar</button>');$('re').onclick=()=>entra(i);return}
 if(r.ok){LS.s('k',k);LS.x('kn');LS.x('i');if(!IOS&&location.hash)history.replaceState(null,'',location.pathname);return arranca()}
 LS.x('kn');LS.x('i');pega('Este enlace ya se ha usado o ha caducado')}

/* ---- datos: lo del servidor más lo que espera en la cola. Lo apuntado se guarda primero aquí ---- */
let S,Q,sel,pes='j',jar,ed=null,suena=false,otra=false,sinRed=false;
function ver(){const j=new Map(S.jugados.map(x=>[x.dia,x])),d=new Map(S.diario.map(x=>[x.id,x]));
 for(const o of Q){if(o.t==='j'){o.r?j.set(o.dia,o):j.delete(o.dia)}else o.borrado?d.delete(o.id):d.set(o.id,o)}
 return{datos:S.datos,jug:[...j.values()],dia:[...d.values()].sort((a,b)=>a.dia<b.dia?1:a.dia>b.dia?-1:0)}}
function apunta(o){const k=x=>x.t+(x.dia&&x.t==='j'?x.dia:x.id);o.ts=new Date().toISOString();o.q=crypto.getRandomValues(new Uint32Array(2)).join('');Q=Q.filter(x=>k(x)!==k(o));Q.push(o);LS.s('cola',Q);pinta();sube()}
async function sube(){if(suena){otra=true;return}suena=true;const env=Q.slice();
 try{const r=await rpc('profe',{k:LS.g('k'),cola:env.map(({q,...o})=>o)});
  if(r.error==='acceso'){['k','s','cola'].forEach(LS.x);location.reload();return}
  if(r.error)throw new Error(r.error);
  const ya=new Set(env.map(x=>x.q));Q=Q.filter(x=>!ya.has(x.q));LS.s('cola',Q);const a=JSON.stringify(S),b=JSON.stringify(r);S=r;LS.s('s',S);const red=sinRed;sinRed=false;if(a!==b||red||env.length)pinta()}
 catch(e){sinRed=true;if(!S.yo)nada();else pinta()}
 finally{suena=false;if(otra){otra=false;sube()}}}
function nada(){caja('<h1>Sin conexión</h1><p>La primera vez hace falta internet.</p><button class="p" id="re">Reintentar</button>');$('re').onclick=arranca}

/* ---- pantallas ---- */
const IJ='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="15" rx="6" ry="6.5"/><path d="M6.500 13h11M6.500 17.500h11M10 8.500 8.500 4M14 8.500 15.500 4M6.500 11.500C3 11 2 8.500 3 7s3.500 0 5 2.500M17.500 11.500C21 11 22 8.500 21 7s-3.500 0-5 2.500"/></svg>',
 ID='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM9 3v18M12.500 8h3M12.500 12h3"/></svg>',OK='<svg viewBox="0 0 16 13"><path d="M2.500 7 6.500 10.500 13.500 2.500" fill="none" stroke="#fff" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function monta(){app.innerHTML=`<section class="pan" id="pj"><div id="cielo"><div id="jar"></div></div><div class="c" id="sem"></div><div class="c" id="jue"></div><div id="bot"><button class="p" data-r="si">Le encantó</button><button class="p" data-r="ok">Pasó</button><button class="p" data-r="no">Aún no</button></div></section>
<section class="pan" id="dia" hidden><form class="c" id="fo" autocomplete="off"><label for="tx" id="lb"></label><input id="tx" type="text" maxlength="500" enterkeyhint="done"><div class="f2"><input id="fe" type="date" aria-label="Fecha"></div><div class="f2"><button type="button" class="g" id="bo">Borrar</button><button id="gu">Guardar</button></div></form><div class="c fs" id="hi"></div><div class="c tx" id="le"></div><div class="c fs" id="li"></div><p class="tx">Si algo os preocupa, al pediatra.</p></section>
<nav><button data-p="j">${IJ}<span>Juego</span></button><button data-p="d">${ID}<span>Diario</span></button></nav>`;
 $('sem').onclick=e=>{const b=e.target.closest('button');if(b&&!desl){sel=b.dataset.d;pinta()}};
 let x0=null,y0,desl=false;$('sem').addEventListener('pointerdown',e=>{x0=e.clientX;y0=e.clientY;desl=false});$('sem').addEventListener('pointerup',e=>{if(x0===null)return;const dx=e.clientX-x0;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(e.clientY-y0)){desl=true;semana(dx<0?7:-7);setTimeout(()=>desl=false,50)}x0=null});$('sem').addEventListener('pointercancel',()=>x0=null);
 $('bot').onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=ver(),h=hoy();if(sel>h)return;const a=v.jug.find(x=>x.dia===sel),r=a&&a.r===b.dataset.r?'':b.dataset.r,g=J.delDia(sel,h,v.jug,v.datos);apunta({t:'j',dia:sel,juego:g.id,r});if(r==='si')jar.fiesta()};
 app.querySelector('nav').onclick=e=>{const b=e.target.closest('button');if(b)va(b.dataset.p)};
 $('fo').onsubmit=e=>{e.preventDefault();guarda()};
 let seg=0;$('bo').onclick=()=>{const t=Date.now();if(t-seg>3000){seg=t;$('bo').textContent='¿Borrar?';setTimeout(()=>{if($('bo'))$('bo').textContent='Borrar'},3000);return}seg=0;const o=ed;form();apunta({t:'d',id:o.id,dia:o.dia,tipo:o.tipo,txt:o.txt,borrado:true})};
 for(const i of['hi','li'])$(i).onclick=e=>{const b=e.target.closest('button');if(!b)return;const o=b.dataset.i?ver().dia.find(x=>x.id===b.dataset.i):{tipo:b.dataset.t};if(ed&&((ed.id&&ed.id===o.id)||(!ed.id&&!o.id&&ed.tipo===o.tipo)))form();else{form(o);$('dia').scrollTop=0;if(!o.id)$('tx').focus()}};
 jar=window.__jar=new window.Jardin($('jar'),{fecha:sel,tipo:tipo(sel)});form()}
const tipo=d=>window.Jardin.tipo(d,d===hoy()?new Date().getHours():12);
function semana(n){const h=hoy(),l=J.mas(sel,-J.sem(sel)+n),ini=S.datos.inicio||h;if(J.mas(l,6)<ini||l>h)return;sel=l<=h&&J.mas(l,6)>=h?h:l<ini?ini:l;pinta()}
function va(p,atras){if(p==='j'&&pes==='j')sel=hoy();if(p==='d'&&pes==='d')form();if(!atras&&p!==pes){if(p==='d')history.pushState({d:1},'');else if(history.state&&history.state.d){history.back();return}}pes=p;pinta()}
function form(o){ed=o||null;const t=o?o.tipo:'otro';$('lb').innerHTML=`<b>${t==='palabra'?'Su primera palabra':t==='pasos'?'Sus primeros pasos':'¿Qué ha hecho?'}</b>`;$('tx').placeholder=t==='palabra'?'¿Qué dijo?':t==='pasos'?'¿Dónde fue? (si quieres)':'Por ejemplo: ha señalado la luz';$('tx').value=o&&o.txt||'';$('fe').value=o&&o.dia||hoy();$('fe').max=hoy();$('bo').hidden=!(o&&o.id);$('bo').textContent='Borrar'}
function guarda(){const t=ed?ed.tipo:'otro',txt=$('tx').value.trim(),dia=$('fe').value;if(!txt&&t!=='pasos')return $('tx').focus();if(!dia||dia>hoy())return $('fe').focus();
 const id=ed&&ed.id||crypto.randomUUID();document.activeElement&&document.activeElement.blur();form();apunta({t:'d',id,dia,tipo:t,txt})}
function pinta(){if(!$('pj'))return;const v=ver(),h=hoy(),ini=v.datos.inicio||h;
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.p===pes));$('pj').hidden=pes!=='j';$('dia').hidden=pes!=='d';jar.mira(pes==='j');
 if(pes==='j'){const l=J.mas(sel,-J.sem(sel)),he=new Set(v.jug.map(x=>x.dia));
  $('sem').innerHTML=Array.from({length:7},(_,i)=>{const d=J.mas(l,i);return`<button data-d="${d}" class="${he.has(d)?'ok ':''}${d===h?'hoy ':''}${d===sel?'sel':''}"${d<ini?' disabled':''} aria-label="${DIA[i]} ${+d.slice(8)} de ${MES[d.slice(5,7)-1]}${he.has(d)?', hecho':''}"><span>${'LMXJVSD'[i]}</span><b>${+d.slice(8)}</b>${OK}</button>`}).join('');
  const g=J.delDia(sel,h,v.jug,v.datos),y=s=>esc(s).replace(/\{yo\}/g,S.yo),a=v.jug.find(x=>x.dia===sel);
  $('jue').innerHTML=`<div class="n"><h1>${y(g.n)}</h1><span>${sinRed&&Q.length?'Sin subir':sel>h?'Puede cambiar':g.papa?'Con papá · 5 minutos':'5 minutos'}</span></div><div><b>Necesitas: </b>${y(g.nec)}</div><ol>${g.pasos.map((p,i)=>`<li><b>${i+1}</b><span>${y(p)}</span></li>`).join('')}</ol><div><b>Aprende: </b>${y(g.ap)}</div><div><b class="r">Cuidado: </b>${y(g.ojo)} Siempre contigo al lado.</div>`;
  $('bot').hidden=sel>h;$('bot').classList.toggle('x',!!a);$('bot').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',!!a&&a.r===b.dataset.r));
  const t=tipo(sel);$('cielo').style.background=window.Jardin.cielo(t);if(jar.o.fecha!==sel||jar.o.tipo!==t||!!jar.o.amigo!==!!g.perro)jar.cambia({fecha:sel,tipo:t,amigo:!!g.perro})}
 else{const pri=t=>v.dia.filter(x=>x.tipo===t).pop(),pa=pri('palabra'),ps=pri('pasos'),f=(t,o,n,sin)=>`<button data-t="${t}"${o?` data-i="${o.id}"`:''}><b>${n}</b><span>${o?corta(o.dia):sin}</span></button>`;
  $('hi').innerHTML=f('palabra',pa,pa?`Su primera palabra: ${esc(pa.txt)}`:'Su primera palabra','¿qué día fue?')+f('pasos',ps,'Sus primeros pasos','cuando lleguen');
  const ul={};v.jug.slice().sort((a,b)=>a.dia<b.dia?-1:1).forEach(x=>{delete ul[x.juego];ul[x.juego]=x.r});const gu=[...(v.datos.gustos||[]),...Object.keys(ul).filter(k=>ul[k]==='si'&&J.por(k)).reverse().slice(0,6).map(k=>'«'+J.por(k).n.replace('{yo}',S.yo)+'»')];
  $('le').hidden=!gu.length;$('le').innerHTML=`<b>Le encanta: </b>${esc(gu.join(', '))}.`;
  const o=v.dia.filter(x=>x!==pa&&x!==ps);$('li').hidden=!o.length;$('li').innerHTML=o.map(x=>`<button data-i="${x.id}"><b class="t">${esc(x.txt||'Pasos')}</b><span>${corta(x.dia)}</span></button>`).join('')}}

let ud;function vuelve(){if(document.hidden||!S||!S.yo)return;if(ud!==hoy()){if(sel===ud)sel=hoy();ud=hoy();if($('fe')&&!ed&&!$('tx').value)form()}pinta();sube()}
function arranca(){S=LS.g('s')||{datos:{},jugados:[],diario:[]};Q=LS.g('cola',[]);sel=ud=hoy();history.replaceState(null,'');
 if(S.yo){monta();pinta();sube()}else{caja('<h1>Entrando…</h1>');sube().then(()=>{if(S.yo&&!$('pj')){monta();pinta()}})}
 if(!arranca.ya){arranca.ya=1;document.addEventListener('visibilitychange',vuelve);addEventListener('online',vuelve);addEventListener('popstate',()=>{if(pes==='d')va('j',true)});setInterval(vuelve,60000)}}

/* se hunde (CSS) y vibra; el iPhone no deja vibrar */
document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('button');if(b&&!b.disabled&&navigator.vibrate)try{navigator.vibrate(12)}catch(_){}});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
const enl=saca(location.hash)||LS.g('i','');
if(LS.g('k'))arranca();else if(ICONO)enl?entra(enl):pega('Falta tu enlace');else if(enl)instala(enl);else caja('<h1>Esta app es privada</h1>');
})();
