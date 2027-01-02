(()=>{'use strict';
const SB='https://yfunwszqwtrdozrvobut.supabase.co',SBK='sb_publishable_oLa-Vq5vLSCKklv4J6O9ag_ZXGvvk_I',J=window.Juegos,app=document.getElementById('pane'),$=i=>document.getElementById(i);
const LS={g(k,d=null){try{const v=localStorage.getItem('profe.'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},s(k,v){try{localStorage.setItem('profe.'+k,JSON.stringify(v));return true}catch(e){return false}},x(k){try{localStorage.removeItem('profe.'+k)}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],DIA=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
const hoy=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const corta=d=>{const[y,m,x]=d.split('-');return`${+x} ${MES[m-1].slice(0,3)}${y===hoy().slice(0,4)?'':' '+y}`};
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),ICONO=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;

async function rpc(f,b){const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(`${SB}/rest/v1/rpc/${f}`,{method:'POST',headers:{apikey:SBK,'Content-Type':'application/json'},body:JSON.stringify(b),signal:c.signal,cache:'no-store'});if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(t)}}

document.documentElement.classList.toggle('ios',IOS);

/* ---- entrar: el enlace (#i=…) solo se gasta al abrir el icono. En Safari, WhatsApp o Chrome solo enseña cómo ponerlo ---- */
const saca=s=>{const m=String(s||'').trim().match(/(?:#i=|^)([\w-]{40,80})$/);return m?m[1]:''};
function caja(h){app.innerHTML=`<div class="en">${h}</div>`}
function pega(m){caja(`<img class="ic" src="icon-192.png" alt=""><h1>${m}</h1><p>Pega aquí tu enlace.</p><input id="pg" type="text" aria-label="Tu enlace" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="pri" id="pb">Entrar</button>`);
 $('pb').onclick=()=>{const i=saca($('pg').value);i?entra(i):$('pg').focus()}}
function instala(i){LS.s('i',i);let pr=null;
 caja(`<img class="ic" src="icon-192.png" alt=""><h1>Pon el icono y entra desde él</h1>${IOS?'<ol><li>Si esto no es Safari, ábrelo en Safari.</li><li>Toca Compartir (está abajo, o dentro de los tres puntos).</li><li>Toca «Añadir a pantalla de inicio» y luego «Añadir». Si sale «Abrir como app web», déjalo encendido.</li><li>Cierra Safari y abre el icono de Zuzú.</li></ol>':'<ol><li>Toca «Instalar». Si no hace nada, abre el menú de Chrome y toca «Añadir a pantalla de inicio».</li><li>Abre el icono de Zuzú.</li></ol><button class="pri" id="ins">Instalar</button><button class="s" id="aqui">Entrar aquí, sin icono</button>'}`);
 if(IOS)return;
 const l=document.createElement('link');l.rel='manifest';l.href='manifest.json';document.head.append(l);
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();pr=e});$('ins').onclick=()=>{if(pr)pr.prompt()};$('aqui').onclick=()=>entra(i)}
async function entra(i){let k=LS.g('kn');if(!k){k=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');if(!LS.s('kn',k))return caja('<h1>El móvil no deja guardar datos</h1><p>Quita la navegación privada y vuelve a probar. El enlace no se ha gastado.</p>')}
 caja('<h1>Entrando…</h1>');let r;
 try{r=await rpc('entrar',{i,k})}catch(e){caja('<h1>Sin conexión</h1><p>El enlace sigue valiendo.</p><button class="pri" id="re">Reintentar</button>');$('re').onclick=()=>entra(i);return}
 if(r.ok){LS.s('k',k);LS.x('kn');LS.x('i');if(!IOS&&location.hash)history.replaceState(null,'',location.pathname);return arranca()}
 LS.x('kn');LS.x('i');pega('Este enlace ya se ha usado o ha caducado')}

/* ---- datos: lo del servidor más lo que espera en la cola. Lo apuntado se guarda primero aquí ---- */
let S,Q,sel,pes='j',mes=null,zj=null,jar,ed=null,suena=false,otra=false,sinRed=false;
function ver(){const j=new Map(S.jugados.map(x=>[x.dia,x])),d=new Map(S.diario.map(x=>[x.id,x]));
 for(const o of Q){if(o.t==='j'){o.r?j.set(o.dia,o):j.delete(o.dia)}else o.borrado?d.delete(o.id):d.set(o.id,o)}
 return{datos:S.datos,jug:[...j.values()],dia:[...d.values()].sort((a,b)=>a.dia<b.dia?1:a.dia>b.dia?-1:0)}}
function apunta(o){const k=x=>x.t+(x.dia&&x.t==='j'?x.dia:x.id);o.ts=new Date().toISOString();o.q=crypto.getRandomValues(new Uint32Array(2)).join('');Q=Q.filter(x=>k(x)!==k(o));Q.push(o);LS.s('cola',Q);pinta();sube()}
async function sube(){if(suena){otra=true;return}suena=true;const env=Q.slice();
 try{const r=await rpc('profe',{k:LS.g('k'),cola:env.map(({q,...o})=>o)});
  if(r.error==='acceso'){['k','s','cola'].forEach(LS.x);location.reload();return}
  if(r.error)throw new Error(r.error);
  const ya=new Set(env.map(x=>x.q));Q=Q.filter(x=>!ya.has(x.q));LS.s('cola',Q);const a=JSON.stringify(S),b=JSON.stringify(r);S=r;LS.s('s',S);const red=sinRed;sinRed=false;if(a!==b||red||env.length)pinta();canal()}
 catch(e){sinRed=true;if(!S.yo)nada();else pinta()}
 finally{suena=false;if(otra){otra=false;sube()}}}
function nada(){caja('<h1>Sin conexión</h1><p>La primera vez hace falta internet.</p><button class="pri" id="re">Reintentar</button>');$('re').onclick=arranca}

/* ---- pantallas ---- */
const svg=d=>'<svg class="fl" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>',OK=svg('M5 12.5l4.5 4.5L19 7.5'),
 IJ='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="15" rx="6" ry="6.5"/><path d="M6.500 13h11M6.500 17.500h11M10 8.500 8.500 4M14 8.500 15.500 4M6.500 11.500C3 11 2 8.500 3 7s3.500 0 5 2.500M17.500 11.500C21 11 22 8.500 21 7s-3.500 0-5 2.500"/></svg>',
 ID='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM9 3v18M12.500 8h3M12.500 12h3"/></svg>';
const nombre=d=>{const h=hoy(),l=DIA[J.sem(d)].toLowerCase()+' '+ +d.slice(8);return d===h?'Hoy, '+l:d===J.mas(h,1)?'Mañana, '+l:DIA[J.sem(d)]+', '+ +d.slice(8)+' de '+MES[d.slice(5,7)-1]};
const ini=()=>S.datos.inicio||hoy(),tipo=d=>window.Jardin.tipo(d,d===hoy()?new Date().getHours():12);
function monta(){app.innerHTML=`<section class="pan" id="pj"><div id="cielo"><div id="jar"></div><button id="jz"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15l12-7.500Z" fill="currentColor"/></svg>Jugar con Zuzú</button></div><div class="w"><div class="wk mini" id="wk" role="group" aria-label="Semana · toca el fondo para abrir el mes"></div></div><div class="w"><section class="sheet"><div class="sh"><h2 id="dt"></h2><span id="nota"></span><button id="hoy" hidden>Hoy</button></div><div id="jue"></div></section></div><div class="w" id="bot"><button class="pri" data-r="si">Le encantó</button><button class="pri" data-r="ok">Pasó</button><button class="pri" data-r="no">Aún no</button></div></section>
<section class="pan" id="pd" hidden><header class="w"><h1>Diario</h1></header><main><div class="w"><section class="sheet"><div class="sh"><h2><label for="tx" id="lb"></label></h2></div><form id="fo" autocomplete="off"><input id="tx" type="text" maxlength="500" enterkeyhint="done"><input id="fe" type="date" aria-label="Fecha"><div class="r"><button type="button" class="sec" id="bo">Borrar</button><button class="pri" id="gu">Guardar</button></div></form></section><section class="sheet"><div class="sh"><h2>Primeras veces</h2></div><ul id="F"></ul></section><section class="sheet" id="le"><div class="sh"><h2>Le encanta</h2></div><p class="txt" id="gs"></p></section><section class="sheet" id="lc"><div class="sh"><h2>Apuntado</h2></div><ul id="L"></ul></section><p class="txt">Si algo os preocupa, al pediatra.</p></div></main></section>
<section id="mes" hidden aria-label="Calendario"><div class="ctop"><h2>Calendario</h2><button class="ib" id="mC" aria-label="Cerrar calendario">${svg('M6 6l12 12M18 6L6 18')}</button></div><div class="mh"><button class="ib" id="mP" aria-label="Mes anterior">${svg('M15 5l-7 7 7 7')}</button><h2 id="mT"></h2><button class="ib" id="mN" aria-label="Mes siguiente">${svg('M9 5l7 7-7 7')}</button></div><div class="mg" id="mG"></div></section>
<section id="zj" hidden aria-label="Jugar con Zuzú"><div class="ctop"><h2>Jugar con Zuzú</h2><button class="ib" id="zC" aria-label="Cerrar">${svg('M6 6l12 12M18 6L6 18')}</button></div><button class="tj" data-z="pilla"><b>Pilla a Zuzú</b><span>Le llama y, al tocarla, se escapa volando.</span></button><button class="tj" data-z="ensena"><b>Zuzú enseña</b><span>Palabras, cucú, gestos y música.</span></button><button class="tj" data-z="esconde"><b>Zuzú se esconde</b><span>Tapa el móvil y que la busque por el sonido.</span></button><button class="tj" data-z="dice"><b>Zuzú dice</b><span>Un sonido o una palabra, para imitarla.</span></button><button class="tj" data-z="toca"><b>Toca a Zuzú</b><span>Zuzú vuela hasta su dedo.</span></button><p>Para salir de un juego, deja pulsada la ✕ dos segundos.</p>${IOS?'<p>Si no se oye, sube el volumen y quita el silencio.</p>':''}</section>
<div id="to" role="status" hidden><span></span><button>Deshacer</button></div>`;
 const n=document.createElement('nav');n.id='nav';n.innerHTML=`<button data-p="j">${IJ}<span>Juego</span></button><button data-p="d">${ID}<span>Diario</span></button>`;const v=$('nav');v?v.replaceWith(n):$('app').append(n);
 n.onclick=e=>{const b=e.target.closest('button');if(b)va(b.dataset.p)};
 /* la semana y el mes, como en Tareas */
 const wk=$('wk'),fondo=t=>!t.closest('[data-d]');wk.addEventListener('pointerdown',e=>{if(fondo(e.target))wk.classList.add('pr')});['pointerup','pointercancel','pointerleave'].forEach(x=>wk.addEventListener(x,()=>wk.classList.remove('pr')));
 desliza(wk,x=>{const d=J.mas(sel,7*x);if(J.mas(d,6-J.sem(d))<ini())return;sel=d<ini()?ini():d;pinta();anim(wk,x)});
 wk.addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b){abreMes();return}if(b.disabled)return;if(b.dataset.d===sel){b.classList.add('prs');setTimeout(()=>b.classList.remove('prs'),150);abreMes()}else{sel=b.dataset.d;pinta()}});
 const otro=x=>{const[y,m]=mes.split('-').map(Number),d=new Date(Date.UTC(y,m-1+x,1)).toISOString().slice(0,7);if(d<ini().slice(0,7))return;mes=d;pMes();anim($('mG'),x)};
 $('mP').onclick=()=>otro(-1);$('mN').onclick=()=>otro(1);$('mC').onclick=()=>{mes=null;pinta()};desliza($('mes'),otro);$('mG').onclick=e=>{const b=e.target.closest('[data-g]');if(!b||b.disabled)return;sel=b.dataset.g;mes=null;pinta()};
 addEventListener('keydown',e=>{if(e.key==='Escape'&&(mes||zj)){paso();pinta()}});
 $('jz').onclick=()=>{zj='m';window.Sonido.prepara();pinta()};$('zC').onclick=()=>{zj=null;pinta()};$('zj').addEventListener('click',e=>{const b=e.target.closest('[data-z]');if(b){zj=b.dataset.z;pinta()}});
 $('hoy').onclick=()=>{sel=hoy();pinta()};
 $('bot').onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=ver(),h=hoy();if(sel>h)return;const a=v.jug.find(x=>x.dia===sel),r=a&&a.r===b.dataset.r?'':b.dataset.r,g=J.delDia(sel,h,v.jug,v.datos);apunta({t:'j',dia:sel,juego:g.id,r});if(r==='si')jar.fiesta()};
 $('fo').onsubmit=e=>{e.preventDefault();guarda()};$('bo').onclick=()=>{const o=ed;edita();if(o)borra(o)};
 for(const i of['F','L'])$(i).onclick=e=>{const l=e.target.closest('li[data-k]');if(!l)return;edita(l.dataset.k?ver().dia.find(x=>x.id===l.dataset.k):{tipo:l.dataset.t});pinta();$('pd').querySelector('main').scrollTop=0;if(!l.dataset.k)$('tx').focus()};
 const mn=$('pd').querySelector('main');mn.addEventListener('scroll',()=>$('pd').classList.toggle('sc',mn.scrollTop>2),{passive:true});fuera(mn);
 jar=window.__jar=new window.Jardin($('jar'),{fecha:sel,tipo:tipo(sel)});edita()}
function anim(el,n){el.classList.remove('sl','sr');void el.offsetWidth;el.classList.add(n>0?'sl':'sr')}
function desliza(el,fn){let x=null,y,at=0;el.addEventListener('touchstart',e=>{x=e.touches.length>1?null:e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
 el.addEventListener('touchend',e=>{if(x==null)return;const t=e.changedTouches[0],dx=t.clientX-x,dy=t.clientY-y;x=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3){at=Date.now();fn(dx<0?1:-1)}},{passive:true});
 el.addEventListener('click',e=>{if(Date.now()-at<350){e.stopImmediatePropagation();e.preventDefault()}},true)}
/* deslizar una fila del Diario a la izquierda la borra, como en Tareas */
let arr=false,noClick=0;
function fuera(mn){mn.addEventListener('click',e=>{if(Date.now()<noClick){e.stopPropagation();e.preventDefault()}},true);
 mn.addEventListener('pointerdown',e=>{const l=e.target.closest('li[data-k]');if(!l||!l.dataset.k||e.button||arr)return;const x0=e.clientX,y0=e.clientY,id=e.pointerId;let on=false,d=0,tr=[];
  const move=v=>{if(v.pointerId!==id)return;const dx=v.clientX-x0,dy=v.clientY-y0;if(!on){if(Math.abs(dy)>10&&Math.abs(dy)>=Math.abs(dx)){off();return}if(dx>-10)return;on=arr=true;l.classList.add('sw');try{l.setPointerCapture(id)}catch(_){}}d=Math.min(0,dx);tr.push([performance.now(),d]);if(tr.length>6)tr.shift();l.style.transform=`translateX(${d}px)`};
  const off=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',end);removeEventListener('pointercancel',end)};
  const end=v=>{if(v.pointerId!==id)return;off();if(!on)return;noClick=Date.now()+350;const a=tr[0]||[0,d],t=performance.now()-a[0],vel=t>0&&t<250?(d-a[1])/t:0,ok=v.type==='pointerup'&&(d<-75&&vel<=0||d<-28&&vel<-.35);
   l.classList.add('back');l.style.transform=ok?'translateX(-100%)':'translateX(0)';setTimeout(()=>{arr=false;const o=ok&&ver().dia.find(x=>x.id===l.dataset.k);if(o){if(ed&&ed.id===o.id)edita();borra(o)}else pinta()},180)};
  addEventListener('pointermove',move);addEventListener('pointerup',end);addEventListener('pointercancel',end)})}
/* aviso con «Deshacer», 8 segundos */
function aviso(m,fn){const t=$('to'),b=t.lastElementChild;t.classList.toggle('un',!!fn);t.firstElementChild.textContent=m;b.hidden=!fn;b.onclick=()=>{t.hidden=true;fn()};t.hidden=false;clearTimeout(aviso.h);aviso.h=setTimeout(()=>t.hidden=true,fn?8000:5000)}
function borra(o){const c={t:'d',id:o.id,dia:o.dia,tipo:o.tipo,txt:o.txt};apunta({...c,borrado:true});aviso('Borrado: '+(o.txt||'Sus primeros pasos'),()=>apunta({...c}))}

/* ---- atrás: un paso cada vez. Cada cosa que se abre deja una entrada en el historial, y nunca más de las que hay abiertas ---- */
let his=history.state&&history.state.z||0,ign=0;
const hondo=()=>(zj?zj==='m'?1:2:0)+(mes?1:0)+(sel!==hoy()?1:0)+(pes==='d'?1+(ed?1:0):0);
function paso(){if(zj)zj=zj==='m'?null:'m';else if(mes)mes=null;else if(pes==='d'){if(ed)edita();else pes='j'}else sel=hoy()}
function cuadra(){if(ign)return;const n=hondo();if(n>his)while(his<n)history.pushState({z:++his},'');else if(n<his){const x=his-n;his=n;ign=1;history.go(-x)}}
addEventListener('popstate',()=>{if(!S||!$('pj'))return;if(ign){ign=0;cuadra();return}if(his>0){his--;paso();pinta()}});
function abreMes(){mes=sel.slice(0,7);pinta()}
function va(p){if(p===pes){if(p==='j')sel=hoy();else edita()}pes=p;mes=zj=null;LS.s('tab',p);pinta()}
function edita(o){ed=o||null;if(!$('fo'))return;const t=o?o.tipo:'otro';$('lb').textContent=t==='palabra'?'Su primera palabra':t==='pasos'?'Sus primeros pasos':o?'Cambiar lo apuntado':'¿Qué ha hecho?';$('tx').placeholder=t==='palabra'?'¿Qué dijo?':t==='pasos'?'¿Dónde fue? (si quieres)':'Por ejemplo: ha señalado la luz';$('tx').value=o&&o.txt||'';$('fe').value=o&&o.dia||hoy();$('fe').max=hoy();$('bo').hidden=!(o&&o.id)}
function guarda(){const t=ed?ed.tipo:'otro',txt=$('tx').value.trim(),dia=$('fe').value;if(!txt&&t!=='pasos')return $('tx').focus();if(!dia||dia>hoy())return $('fe').focus();
 const id=ed&&ed.id||crypto.randomUUID();document.activeElement&&document.activeElement.blur();edita();apunta({t:'d',id,dia,tipo:t,txt});aviso('Apuntado: '+nombre(dia).toLowerCase())}
function pMes(){$('mes').hidden=!mes;if(!mes)return;const[y,m]=mes.split('-').map(Number),h=hoy(),he=new Set(ver().jug.map(x=>x.dia)),p=mes+'-',off=J.sem(p+'01'),nd=new Date(Date.UTC(y,m,0)).getUTCDate(),cola=(7-(off+nd)%7)%7;$('mT').textContent=MES[m-1]+' '+y;
 const G=$('mG');G.style.gridTemplateRows='auto repeat('+(off+nd+cola)/7+',minmax(0,1fr))';
 G.innerHTML=[...'LMXJVSD'].map(x=>`<div class="dh">${x}</div>`).join('')+'<div class="o"></div>'.repeat(off)+Array.from({length:nd},(_,i)=>{const d=p+String(i+1).padStart(2,'0');return`<button data-g="${d}" class="${d===h?'t ':''}${d===sel?'sel':''}"${d<ini()?' disabled':''} aria-label="${nombre(d)}${he.has(d)?', hecho':''}"><b>${i+1}</b>${he.has(d)?`<span class="p v">${OK}</span>`:''}</button>`}).join('')+'<div class="o"></div>'.repeat(cola)}
function pinta(){if(!$('pj')||arr)return;const v=ver(),h=hoy(),T=i=>$(i);cuadra();
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.p===pes));T('pj').hidden=pes!=='j';T('pd').hidden=pes!=='d';jar.mira(pes==='j'&&!mes&&!zj);pMes();$('zj').hidden=!zj;
 window.Jugar.pon(zj==='m'?null:zj,{fecha:h,tipo:tipo(h),nombre:typeof S.datos.nombre==='string'?S.datos.nombre.trim().normalize('NFC'):'',voz:typeof S.datos.nombre_voz==='string'?S.datos.nombre_voz:'',visto:!!LS.g('jugar'),alVer:()=>LS.s('jugar',1),sale:()=>{zj='m';pinta()}});
 if(pes==='j'){const l=J.mas(sel,-J.sem(sel)),he=new Set(v.jug.map(x=>x.dia)),c=d=>+d.slice(8)+' '+MES[d.slice(5,7)-1].slice(0,3);
  T('wk').innerHTML=(h<l||h>J.mas(l,6)?`<div class="wkl">${c(l)} – ${c(J.mas(l,6))}</div>`:'')+Array.from({length:7},(_,i)=>{const d=J.mas(l,i);return`<button data-d="${d}" class="${d===h?'t':''}" aria-pressed="${d===sel}"${d<ini()?' disabled':''} aria-label="${nombre(d)}${he.has(d)?', hecho':''}"><small>${'LMXJVSD'[i]}</small><b>${+d.slice(8)}</b><i>${he.has(d)?OK:'–'}</i></button>`}).join('');
  const g=J.delDia(sel,h,v.jug,v.datos),y=s=>esc(s).replace(/\{yo\}/g,S.yo),a=v.jug.find(x=>x.dia===sel);
  T('dt').textContent=nombre(sel);T('hoy').hidden=sel===h;T('nota').textContent=sinRed&&Q.length?'Sin subir':sel>h?'Puede cambiar':g.papa?'Con papá'+(sel===h?' · 5 minutos':''):sel===h?'5 minutos':'';
  T('jue').innerHTML=`<h3>${y(g.n)}</h3><div><b>Necesitas: </b>${y(g.nec)}</div><ol>${g.pasos.map((p,i)=>`<li><b>${i+1}</b><span>${y(p)}</span></li>`).join('')}</ol><div><b>Aprende: </b>${y(g.ap)}</div><div><b class="r">Cuidado: </b>${y(g.ojo)} Siempre contigo al lado.</div>`;
  T('bot').hidden=sel>h;T('bot').classList.toggle('x',!!a);T('bot').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',!!a&&a.r===b.dataset.r));
  const t=tipo(sel);T('cielo').style.background=window.Jardin.cielo(t);if(jar.o.fecha!==sel||jar.o.tipo!==t||!!jar.o.amigo!==!!g.perro)jar.cambia({fecha:sel,tipo:t,amigo:!!g.perro})}
 else{const pri=t=>v.dia.filter(x=>x.tipo===t).pop(),pa=pri('palabra'),ps=pri('pasos'),li=(o,t,n,e)=>`<li data-k="${o?o.id:''}" data-t="${t}"><div class="bx"><button class="tx"><span>${esc(n)}</span><em>${e}</em></button></div></li>`;
  T('F').innerHTML=li(pa,'palabra',pa?'Su primera palabra: '+pa.txt:'Su primera palabra',pa?corta(pa.dia):'¿qué día fue?')+li(ps,'pasos','Sus primeros pasos'+(ps&&ps.txt?': '+ps.txt:''),ps?corta(ps.dia):'cuando lleguen');
  const ul={};v.jug.slice().sort((a,b)=>a.dia<b.dia?-1:1).forEach(x=>{delete ul[x.juego];ul[x.juego]=x.r});const gu=[...(v.datos.gustos||[]),...Object.keys(ul).filter(k=>ul[k]==='si'&&J.por(k)).reverse().slice(0,6).map(k=>'«'+J.por(k).n.replace('{yo}',S.yo)+'»')];
  T('le').hidden=!gu.length;const f=gu.join(', ');T('gs').textContent=f.charAt(0).toUpperCase()+f.slice(1)+'.';
  const o=v.dia.filter(x=>x!==pa&&x!==ps);T('lc').hidden=!o.length;T('L').innerHTML=o.map(x=>li(x,x.tipo,x.txt||'Sus primeros pasos',corta(x.dia))).join('')}}

/* ---- tiempo real, como en Mi rutina. Aquí el aviso es solo «hay algo nuevo»: los datos se piden después con la clave de siempre.
   El nombre del canal es secreto y solo lo da la base de datos a quien tiene acceso. Si se corta, queda el repaso de cada minuto ---- */
const escribe=()=>{const a=document.activeElement;return!!a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)};
let ws=null,hb=null,ref=1,retry=1000,tp=null;
const manda=o=>{try{ws&&ws.readyState===1&&ws.send(JSON.stringify(o))}catch(e){}};
function toque(d){clearTimeout(tp);tp=setTimeout(()=>{if(document.hidden)return;if(escribe()||arr){toque(3000);return}sube()},d||600)}
function canal(){const c=S&&S.datos.canal;if(!c||document.hidden||navigator.onLine===false||ws&&ws.readyState<2)return;const w=ws=new WebSocket(SB.replace('https','wss')+'/realtime/v1/websocket?apikey='+SBK+'&vsn=1.0.0');
 w.onopen=()=>{retry=1000;manda({topic:'realtime:'+c,event:'phx_join',payload:{config:{broadcast:{self:false},presence:{key:''},postgres_changes:[],private:false}},ref:String(ref++),join_ref:'1'});clearInterval(hb);hb=setInterval(()=>manda({topic:'phoenix',event:'heartbeat',payload:{},ref:String(ref++)}),25000)};
 w.onmessage=e=>{try{if(JSON.parse(e.data).event==='broadcast')toque()}catch(x){}};
 w.onclose=()=>{clearInterval(hb);if(ws===w)ws=null;setTimeout(canal,retry);retry=Math.min(retry*2,60000)};w.onerror=()=>{try{w.close()}catch(e){}}}

let ud;function vuelve(){if(document.hidden||!S||!S.yo||!$('pj'))return;if(escribe()||arr){toque(3000);return}if(ud!==hoy()){if(sel===ud)sel=hoy();ud=hoy();if(!ed&&!$('tx').value)edita()}pinta();sube()}
function arranca(){S=LS.g('s')||{datos:{},jugados:[],diario:[]};Q=LS.g('cola',[]);sel=ud=hoy();pes=LS.g('tab')==='d'?'d':'j';
 if(S.yo){monta();pinta();sube()}else{caja('<h1>Entrando…</h1>');sube().then(()=>{if(S.yo&&!$('pj')){monta();pinta()}})}
 if(!arranca.ya){arranca.ya=1;document.addEventListener('visibilitychange',vuelve);addEventListener('online',vuelve);setInterval(vuelve,60000)}}

/* ---- teclado: la app ocupa solo lo que se ve (rutina/index.html) ---- */
{const v=window.visualViewport;let mx=0,mw=0;const fit=()=>{if(v&&v.scale>1.01)return;const h=Math.round(v?v.height:innerHeight),w=innerWidth;if(w!==mw){mw=w;mx=0}mx=Math.max(mx,h);
 const a=$('app');a.style.setProperty('--vh',h+'px');a.style.top=(v?Math.round(v.offsetTop):0)+'px';a.classList.toggle('kb',mx-h>150)};
 (v||window).addEventListener('resize',fit);if(v)v.addEventListener('scroll',fit);fit()}
/* en Mi rutina, familia.css se mide dentro de una ventana a 1/0,9 del ancho del móvil; aquí no hay ventana: se ajustan los cortes de pantalla estrecha */
if(innerWidth<=700)for(const h of document.styleSheets)try{if(/familia\.css/.test(h.href||''))for(const r of h.cssRules)if(r.media)r.media.mediaText=r.media.mediaText.replace(/(m(?:ax|in)-width:\s*)([\d.]+)px/g,(m,t,n)=>t+n*.9+'px')}catch(e){}
/* ---- versiones nuevas (rutina/index.html) ---- */
if('serviceWorker'in navigator){navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{const safeNow=()=>!(window.Jugar.abierto()||escribe()||arr||ed||$('tx')&&$('tx').value.trim()||$('pg')||$('to')&&!$('to').hidden||Q&&Q.length&&(navigator.onLine===false||suena));
 let W=null;const autoUp=()=>{if(W&&safeNow()){const w=W;W=null;w.postMessage('skip')}};document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(autoUp,300)});setInterval(autoUp,20000);
 const ask=w=>{if(!w)return;W=w;if(safeNow()){autoUp();return}if($('updB'))return;const b=document.createElement('div');b.id='updB';b.innerHTML='<span>Nueva versión disponible</span><button>Actualizar</button>';b.querySelector('button').onclick=e=>{const t=e.currentTarget;t.disabled=true;t.textContent='Actualizando…';b.querySelector('span').textContent='Cargando la nueva versión';LS.s('medio',$('tx')&&$('tx').value.trim()?{txt:$('tx').value,dia:$('fe').value,ed}:null);w.postMessage('skip');setTimeout(()=>location.reload(),4000)};document.body.appendChild(b)};
 if(reg.waiting&&navigator.serviceWorker.controller)ask(reg.waiting);reg.addEventListener('updatefound',()=>{const w=reg.installing;w&&w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)ask(w)})});setInterval(()=>reg.update().catch(()=>{}),300000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg.update().catch(()=>{})});addEventListener('online',()=>reg.update().catch(()=>{}))}).catch(()=>{});
 let rl=!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(rl){rl=false;return}rl=true;location.reload()})}
/* se hunde (CSS) y vibra 12 ms; el iPhone no deja vibrar */
document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('button');if(b&&!b.disabled&&navigator.vibrate){try{navigator.vibrate(12)}catch(_){}}},{passive:true,capture:true});

const enl=saca(location.hash)||LS.g('i','');
if(LS.g('k')){arranca();const m=LS.g('medio');if(m&&$('tx')){LS.x('medio');pes='d';edita(m.ed);$('tx').value=m.txt;$('fe').value=m.dia;pinta()}}
else if(ICONO)enl?entra(enl):pega('Falta tu enlace');else if(enl)instala(enl);else caja('<h1>Esta app es privada</h1>');
})();
