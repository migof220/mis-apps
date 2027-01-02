/* «Casa»: lo de casa que se lleva entre dos, igual en los dos móviles y en el ordenador. En Tareas es una fila que la abre en una ventana; en casa.html va arriba, dentro de la página.
   Lo que enseña: las líneas de la tarea t-casa (app 'tareas', col 't'), en exp, bajo «## Comprar» y «## Hacer»; y las tareas con data.casa = 'hacer' (salen en Hacer el día que toca) o 'tramite'. Con data.arch, en «Más adelante».
   Nadie escribe el texto entero: cada cambio es una orden para la función casa_op de la base de datos, que lo aplica sobre lo que haya en ese momento. Lleva su id: repetida, no cuenta dos veces. Sin conexión esperan en casa.cola, y mientras tanto se ven ya puestas.
   data.mk = {'c|línea' o 'h|línea': el día en que se marcó}: lo marcado otro día no se enseña, y se quita del texto con el siguiente cambio.
   opt.docs(): las tareas que ya tiene la página (si no, las pide aquí y las guarda en casa.docs); opt.llega(filas): lo que contesta la base de datos; opt.cambia(); opt.abre(id): abre una tarea; opt.en: el sitio donde se pinta (si no, en una ventana) */
window.CASA=opt=>{'use strict';
const P=window.parent,SB='https://ywrysnfdytaavzflxjxj.supabase.co',SBK='sb_publishable_797lmPOIEOpyI-hY2V8GRw_xRFlbqGE',OWN='3854aeb9-0e9d-4ede-9c70-0d11a65ff967',ID='t-casa';
const LS={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},hoy=()=>new Date().toLocaleDateString('sv-SE');
const svg=d=>`<svg class="fl" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`,OK='<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg></i>';

/* ---- el texto: lo mismo que privado.casa_texto en la base de datos ---- */
const sin=l=>String(l||'').replace(/^\s*[•✓-](\s+\[[ xX]\])?\s+/,''),nuc=l=>sin(l).replace(/( · |, )pedido el \d+\/\d+/,'').replace(/[¿?]/g,'').trim(),ok=l=>/^\s*(✓|-\s\[[xX]\])\s/.test(l),sec=l=>/comprar/i.test(l)?'c':'h';
const lim=t=>{t=String(t||'').slice(0,300).replace(/\s+/g,' ').trim();return nuc(/^[•✓-]\s/.test(t)?t:'• '+t)};
function texto(d,o,T){const fin=/^\d{4}-/.test(d.done||'')?d.done:null,mk0=d.mk||{},M={};let L=[],s='h';for(const l of String(d.exp||'').trim()?String(d.exp).split('\n'):[]){if(/^##\s/.test(l)){s=sec(l);L.push(l);continue}if(ok(l)){const k=s+'|'+nuc(l),n=mk0[k]||fin||T;if(n<T)continue;M[k]=n}L.push(l)}
 if(o){const q=o.s,t=lim(o.t),v=lim(o.n),k=q+'|'+t;let u=-1;s='h';if(t)for(let i=0;i<L.length;i++){if(/^##\s/.test(L[i])){s=sec(L[i]);continue}if(s!==q||!L[i].trim()||nuc(L[i])!==t)continue;if(o.a==='marca'&&ok(L[i])===!!o.on)continue;u=i;break}
  if(!t);else if(o.a==='marca'){if(u>=0){L[u]=(o.on?'✓ ':'• ')+sin(L[u]);if(o.on)M[k]=T;else delete M[k]}}
  else if(o.a==='quita'||o.a==='cambia'&&!v){if(u>=0){L.splice(u,1);delete M[k]}}
  else if(o.a==='cambia'&&u>=0){const h=ok(L[u]);L[u]=(h?'✓ ':'• ')+v;if(h){M[q+'|'+v]=M[k]||T;if(v!==t)delete M[k]}}
  else if(o.a==='mas'&&u>=0){L[u]='• '+sin(L[u]);delete M[k]}
  else{const x='• '+(o.a==='mas'?t:v);let p=-1;for(let i=0;i<L.length;i++){if(/^##\s/.test(L[i])){if(p>=0)break;if(/comprar|hacer/i.test(L[i])&&sec(L[i])===q)p=i}else if(p>=0&&L[i].trim())p=i}
   if(p>=0)L.splice(p+1,0,x);else if(q==='c')L.unshift('## Comprar',x);else L.push('## Hacer',x)}}
 return{exp:L.join('\n'),mk:M,quedan:L.filter(l=>l.trim()&&!/^##\s/.test(l)&&!ok(l)).length}}
/* una orden, puesta ya aquí mientras llega a la base de datos */
function aplica(D,o,T){if(['mas','marca','cambia','quita'].includes(o.a)){const d=D[ID]||{txt:'Casa',pos:50,date:T,exp:'',done:T},r=texto(d,o,T),v=Object.assign({},d,{exp:r.exp,mk:r.mk});if(r.quedan){delete v.done;if(d.done||!(d.date>=T))v.date=T}else if(!d.done)v.done=T;D[ID]=v;return}
 const d=D[o.k];if(!d)return;const v=Object.assign({},d);if(o.a==='hecha'){if(o.on)v.done=o.d;else delete v.done}else if(o.a==='casilla'){const f=o.f==='txt'?'txt':'exp',L=String(v[f]||'').split('\n'),i=L.indexOf(o.t);if(i<0)return;L[i]=o.n;v[f]=L.join('\n')}D[o.k]=v}

/* ---- datos ---- */
const es=(id,d)=>!!d&&!d.del&&(id===ID||!!d.casa&&!d.note&&!DOS.doble(d));
let C=LS.get('casa.docs',{}),Q=LS.get('casa.cola',[]),EN=false,PL=false;
const todo=()=>{const B=opt.docs?opt.docs():C,D={};for(const k in B)if(es(k,B[k]))D[k]=B[k];for(const o of Q)aplica(D,o,o.d);return D};
async function req(path,body){const t=P!==window&&P.sbTok?await P.sbTok():null;if(!t)throw new Error('noauth');const c=new AbortController(),h=setTimeout(()=>c.abort(),30000);
 try{const r=await fetch(SB+path,{method:body?'POST':'GET',signal:c.signal,headers:{apikey:SBK,Authorization:'Bearer '+t,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});if(!r.ok){const e=new Error('http '+r.status);e.st=r.status;throw e}return await r.json()}finally{clearTimeout(h)}}
const cambia=()=>{pinta();if(opt.cambia)opt.cambia()};
function haz(o){Q.push(Object.assign({id:(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2)),d:hoy()},o));LS.set('casa.cola',Q);cambia();sube()}
let NS=0;/* cuántas han llegado: una lectura empezada antes no vale */
async function sube(){if(EN||!Q.length||navigator.onLine===false)return;EN=true;try{while(Q.length){const o=Q[0];let R=null;try{R=await req('/rest/v1/rpc/casa_op',{p:o})}catch(e){if(!(e.st>=400&&e.st<500)||[401,403,408,429].includes(e.st))throw e}
   NS++;Q=Q.filter(x=>x.id!==o.id);LS.set('casa.cola',Q);if(R){if(opt.llega)opt.llega(R);else{for(const r of R)if(r.deleted)delete C[r.id];else C[r.id]=r.data;LS.set('casa.docs',C)}}cambia()}}catch(e){}finally{EN=false}}
/* la lista entera cada vez: lo que ya no se comparte desaparece también de aquí */
async function pull(){sube();if(opt.docs||PL||navigator.onLine===false||P===window||!P.sbTok)return;PL=true;const n=NS;
 try{const R=await req('/rest/v1/docs?app=eq.tareas&col=eq.t&user_id=eq.'+OWN+'&deleted=is.false&or=(id.eq.'+ID+',data-%3Ecasa.not.is.null)&select=id,data&order=id.asc');if(n!==NS||EN)return;const N={};for(const r of R)N[r.id]=r.data||{};if(JSON.stringify(N)!==JSON.stringify(C)){C=N;LS.set('casa.docs',C);cambia()}}catch(e){}finally{PL=false}}

/* ---- qué hay ---- */
const por=(a,b)=>(+a.d.pos||0)-(+b.d.pos||0)||(a.id<b.id?-1:1);
function que(D,T){const A=Object.keys(D).filter(id=>id!==ID).map(id=>({id,d:D[id]})),hec=x=>x.d.done===T,viva=x=>!x.d.done&&!x.d.arch,toca=x=>viva(x)&&REGLAS.dia(x.d,T)===T,lin={c:[],h:[]};let s='h';
 for(const l of texto(D[ID]||{},null,T).exp.split('\n')){if(/^##\s/.test(l)){s=sec(l);continue}if(l.trim())lin[s].push({t:sin(l),n:nuc(l),ok:ok(l)})}
 return{lin,hacer:A.filter(x=>x.d.casa!=='tramite'&&(toca(x)||hec(x))).sort(por),tram:A.filter(x=>x.d.casa==='tramite'&&(viva(x)||hec(x))).sort(por),mas:A.filter(x=>!x.d.done&&x.d.arch).sort(por)}}
/* lo que hay que hacer el día F: hoy, las líneas sin marcar y lo que toca y no espera; otro día, lo que tenga esa fecha */
function pend(F){const T=hoy(),D=todo(),q=que(D,T),v=(x,d)=>!x.d.done&&!x.d.arch&&REGLAS.dia(x.d,T)===d&&!DOS.espera(x.id,x.d,d);if(F<T)return null;
 const L=Object.keys(D).filter(id=>id!==ID).map(id=>({id,d:D[id]})).filter(x=>v(x,F)),t=L.filter(x=>x.d.casa==='tramite').length,r={c:F===T?q.lin.c.filter(l=>!l.ok).length:0,h:(F===T?q.lin.h.filter(l=>!l.ok).length:0)+L.length-t,t};return r.c+r.h+r.t?r:null}
/* la fila de Tareas dice qué queda */const dice=r=>r?[r.c&&'Comprar '+r.c,r.h&&'Hacer '+r.h,r.t&&(r.t>1?r.t+' trámites':'1 trámite')].filter(Boolean).join(' · '):'';

/* ---- pantalla ---- */
const caja=el('div','cas'),S={};let mas=false,ed=null,Z=null;/* Z: recién marcadas, quietas 3 segundos en su sitio */
const quieta=k=>{Z=Z||new Map();if(!Z.has(k))Z.set(k,1);clearTimeout(quieta.h);quieta.h=setTimeout(()=>{Z=null;pinta()},ESPERA)};
for(const[q,t,p]of[['c','Comprar','Añadir a la compra'],['h','Hacer','Añadir algo que hacer'],['t','Trámites'],['m','Más adelante']]){const s=S[q]={b:el('section'),u:el('ul')};
 if(q==='m'){s.h=el('button','csm');s.h.type='button';s.h.onclick=()=>{mas=!mas;pinta()}}else s.h=el('h3','',t);s.b.append(s.h,s.u);
 if(p){const f=el('form'),i=s.i=el('input');i.placeholder=p;i.setAttribute('aria-label',p);i.maxLength=300;i.autocomplete='off';i.enterKeyHint='done';f.append(i);s.b.insertBefore(f,s.u);f.onsubmit=e=>{e.preventDefault();const t=lim(i.value);i.value='';if(t)haz({a:'mas',s:q,t})}}
 caja.append(s.b)}
const casilla=(on,t,f)=>{const b=el('button','csk');b.type='button';b.setAttribute('role','checkbox');b.setAttribute('aria-checked',on);b.setAttribute('aria-label',t);b.innerHTML=OK;b.onclick=f;return b};
const alFinal=(L,k,on)=>{const z=x=>on(x)&&!(Z&&Z.has(k(x)));return[...L.filter(x=>!z(x)),...L.filter(z)]};
function linea(l,q){const k=q+'|'+l.n,e=el('li',l.ok?'csh':'');e.dataset.k=k;e.append(casilla(l.ok,l.t,()=>{quieta(k);haz({a:'marca',s:q,t:l.n,on:!l.ok})}));
 const b=el('button','cst');b.type='button';b.append(el('span','',l.t));b.onclick=()=>{const i=el('input','cse');i.value=l.t;i.maxLength=300;i.enterKeyHint='done';i.setAttribute('aria-label','Cambiar la línea. Vacía, se quita');ed=i;b.replaceWith(i);i.focus();let ya=false;const fin=v=>{if(ya)return;ya=true;ed=null;const t=lim(v);if(v!=null&&t!==l.n)haz(t?{a:'cambia',s:q,t:l.n,n:t}:{a:'quita',s:q,t:l.n});else pinta()};i.onkeydown=x=>{if(x.key==='Enter'&&!x.isComposing){x.preventDefault();fin(i.value)}else if(x.key==='Escape'){x.preventDefault();x.stopPropagation();fin(null)}};i.onblur=()=>fin(i.value)};e.append(b);return e}
const tit=d=>TITU(d.txt)||'Tarea',sub=d=>d.casa==='tramite'&&!d.done?d.falta||DOS.bajo(DOS.falta(d),''):'';
function tarea(x){const e=el('li',x.d.done?'csh':'');e.dataset.k=x.id;e.append(casilla(!!x.d.done,tit(x.d),()=>{quieta(x.id);haz({a:'hecha',k:x.id,on:!x.d.done})}));const b=el('button','cst');b.type='button';b.append(el('span','',tit(x.d)));const s=sub(x.d);if(s)b.append(el('small','',String(s)));b.onclick=()=>opt.abre?opt.abre(x.id):abre(x.id);e.append(b);return e}
function pinta(){if(ed&&ed.isConnected)return;const T=hoy(),q=que(todo(),T),f=document.activeElement,fk=caja.contains(f)&&f.closest('li')&&[f.closest('li').dataset.k,f.className];
 const lin=s=>alFinal(q.lin[s],l=>s+'|'+l.n,l=>l.ok).map(l=>linea(l,s)),tar=L=>alFinal(L,x=>x.id,x=>!!x.d.done).map(tarea);
 S.c.u.replaceChildren(...lin('c'));S.h.u.replaceChildren(...tar(q.hacer),...lin('h'));S.t.u.replaceChildren(...tar(q.tram));S.t.b.hidden=!q.tram.length;S.m.b.hidden=!q.mas.length;
 S.m.h.innerHTML=svg('M6 9l6 6 6-6');S.m.h.prepend('Más adelante · '+q.mas.length);S.m.h.setAttribute('aria-expanded',mas);S.m.u.replaceChildren(...(mas?q.mas.map(tarea):[]));for(const s of'chtm')S[s].u.hidden=!S[s].u.children.length;
 if(fk){const l=[...caja.querySelectorAll('li')].find(l=>l.dataset.k===fk[0]),b=l&&l.querySelector('.'+fk[1]);if(b)b.focus({preventScroll:true})}if(ab)lee()}

/* ---- una tarea entera, solo para leerla y marcar: donde no hay otra pantalla para eso ---- */
let ab=null;const ventana=(c,t)=>{const d=el('dialog','rcd '+c),h=el('div','rch'),H=el('h3','',t),x=el('button'),b=el('div','rcb');H.id='cs'+c;d.setAttribute('aria-labelledby',H.id);x.type='button';x.setAttribute('aria-label','Cerrar');x.innerHTML=svg('M6 6l12 12M18 6L6 18');x.onclick=()=>d.close();b.tabIndex=-1;h.append(H,x);d.append(h,b);d.addEventListener('click',e=>{if(e.target===d)d.close()});document.body.append(d);return{d,H,b}};
let VT=null,VL=null;
function enlaces(e,t){let i=0;for(const m of t.matchAll(/\[([^\]]+)\]\((https:\/\/[^\s)<>"']+)\)|https:\/\/[^\s<>"')]*[^\s<>"')?]/g)){e.append(t.slice(i,m.index));const a=el('a','',m[1]||m[0]);a.href=m[2]||m[0];a.target='_blank';a.rel='noopener noreferrer';e.append(a);i=m.index+m[0].length}e.append(t.slice(i));return e}
function lee(){const d=todo()[ab];if(!d){VL.d.close();return}VL.H.textContent=tit(d);const O=[],y=VL.b.scrollTop,k=ab;
 const cuerpo=(x,f,n0)=>{let cp=false;String(x||'').split('\n').forEach((l,n)=>{if(n<n0)return;if(l.trim()==='```'){cp=!cp;return}const m=!cp&&/^\s*(?:([•✓])|-\s\[( |x|X)\])\s+(\S.*)$/.exec(l);
   if(m){const on=m[1]==='✓'||/x/i.test(m[2]||''),b=el('button','csc'+(on?' csh':''));b.type='button';b.setAttribute('role','checkbox');b.setAttribute('aria-checked',on);b.innerHTML=OK;b.append(el('span','',m[3]));b.onclick=()=>haz({a:'casilla',k,f,t:l,n:m[1]?DOS.tog(l,true):l.replace(/\[[ xX]\]/,on?'[ ]':'[x]')});O.push(b)}
   else if(l.startsWith('## '))O.push(el('h4','',l.slice(3)));else if(l.trim())O.push(enlaces(el('p'),l))})};
 const s=d.falta;if(s&&!d.done)O.push(el('p','rcg',String(s)));cuerpo(d.txt,'txt',1);cuerpo(d.exp,'exp',0);const b=el('button','csb',d.done?'Sin hacer':'Hecha');b.type='button';b.onclick=()=>{VL.d.close();haz({a:'hecha',k,on:!d.done})};O.push(b);VL.b.replaceChildren(...O);VL.b.scrollTop=y}
function abre(id){if(!VL){VL=ventana('csl','');VL.d.addEventListener('close',()=>{ab=null})}ab=id;lee();if(ab){VL.d.showModal();VL.b.scrollTop=0;VL.b.focus()}}

if(opt.en)opt.en.append(caja);
function ver(){if(!VT){VT=ventana('csv','Casa');VT.b.append(caja)}pinta();pull();if(opt.pull)opt.pull();if(!VT.d.open)VT.d.showModal();VT.b.scrollTop=0;VT.b.focus()}
let vis=false;new IntersectionObserver(L=>{const v=L[L.length-1].isIntersecting;if(v&&!vis){pull();pinta()}vis=v}).observe(caja);
/* a la vista, se pregunta cada 15 segundos */setInterval(()=>{if(document.hidden)return;if(Q.length)sube();if(vis){pull();if(opt.pull)opt.pull()}},15000);
let DI=hoy();setInterval(()=>{if(DI!==hoy()){DI=hoy();cambia()}},30000);
addEventListener('online',pull);document.addEventListener('visibilitychange',()=>{if(!document.hidden)pull()});pinta();pull();
return{pull,pinta,ver,cierra:()=>{if(VT&&VT.d.open)VT.d.close()},es,pend,dice,hoyHecha:()=>{const d=todo()[ID];return!!d&&d.done===hoy()},texto}};
