/* Estadísticas (Tareas, móvil y ordenador): Gastos (gastos.js) y Puntos. v243: una sola línea de botones, Personal, Casa y Puntos.
   Puntos: total por mes de los eventos del calendario cuyo título son solo símbolos. Cada símbolo suma 1 (un emoji de varias piezas es uno), menos PUNTOS_NO.
   Un evento de varios días cuenta una vez, en el mes en que empieza. Solo lee: usa la función «calendario», que admite como mucho 120 días por lectura. */
(()=>{'use strict';
const NO=['🔴','💦'],INI='2025-06',pad=n=>String(n).padStart(2,'0');
const ym=d=>d.getFullYear()+'-'+pad(d.getMonth()+1),mv=(y,n)=>ym(new Date(+y.slice(0,4),+y.slice(5)-1+n,1)),d1=y=>new Date(+y.slice(0,4),+y.slice(5)-1,1);
const SG=typeof Intl!=='undefined'&&Intl.Segmenter?new Intl.Segmenter('es',{granularity:'grapheme'}):null;
const partes=t=>SG?[...SG.segment(t)].map(x=>x.segment):[...t];
const vale=t=>{t=String(t||'');if(/[\p{L}\p{N}]/u.test(t))return 0;return partes(t).map(x=>x.replace(/[\s\u200B\u2060\uFE0E\uFE0F]/gu,'')).filter(x=>x&&!NO.includes(x)).length};
const cuenta=(L,fin)=>{const S=new Set(),m={};for(const e of L){const y=e.allDay?String(e.start).slice(0,7):ym(new Date(e.start)),k=e.id+'|'+e.start;if(y<INI||y>fin||S.has(k))continue;S.add(k);const v=vale(e.title);if(v)m[y]=(m[y]||0)+v}return m};
window.ESTAD=(box,G,opt)=>{
const LS={get:()=>{try{return JSON.parse(localStorage.getItem('tar.pun')||'null')}catch(e){return null}},set:v=>{try{localStorage.setItem('tar.pun',JSON.stringify(v))}catch(e){}}};
const nav=box.querySelector('.esn'),gas=box.querySelector('#gas'),pun=box.querySelector('.esp');nav.classList.add('gs');pun.classList.add('gs');
if(!document.getElementById('punCss')){const s=document.createElement('style');s.id='punCss';s.textContent=`
.esn{margin-bottom:var(--sep)}.esn .gse{display:inline-flex}.esn .gse button{padding:0 16px}@media(max-width:699px){.esn .gse{display:flex}.esn .gse button{flex:1 1 auto;padding:0 8px}}.esp .gn button:disabled{opacity:.3;cursor:default}
.esp .pg{display:flex;align-items:flex-end;gap:4px;list-style:none;margin:0 0 8px;padding:14px 8px 8px;background:var(--gtj,var(--gc));border:1.5px solid var(--raya);border-radius:12px;--ps:color-mix(in srgb,var(--neon) 48%,var(--gi))}
.esp .pg>li:nth-child(n){flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;margin:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none;min-height:0}
.esp .pg b{font-size:var(--t1);line-height:20px;font-weight:800;font-variant-numeric:tabular-nums}
.esp .pg i{display:block;width:100%;max-width:44px;min-height:3px;margin:3px 0 6px;border-radius:7px 7px 3px 3px;background:color-mix(in srgb,var(--ps) 84%,var(--gc))}
.esp .pg .z b{font-weight:600;color:var(--gm)}.esp .pg .z i{border-radius:2px;background:var(--gm);opacity:.5}
.esp .pg span{font-size:var(--t2);line-height:15px;color:var(--gm);white-space:nowrap}.esp .pg small{font-size:var(--t2);line-height:15px;height:15px;color:var(--gm)}
.esp .pg .h i{background:var(--ps);box-shadow:var(--luz)}.esp .pg .h b,.esp .pg .h span{color:var(--neon)}.esp .pg .h span{font-weight:800}
@media(min-width:700px){.esp .pg{gap:10px;padding:18px 16px 10px}.esp .pg b{font-size:var(--t1);line-height:22px}.esp .pg span{font-size:var(--t1)}}`;document.head.appendChild(s)}
let ap='g',C=LS.get(),fin=null,lee=null,err='',ult=0,vis='';
const hoy=()=>ym(new Date());
/* media al mes de cada año que se ve: solo meses terminados (también al leer la copia); los que están a 0 cuentan */
const media=(m,A,H)=>A.map(a=>{let t=0,n=0;for(let y=a+'-01';y<=a+'-12'&&y<H;y=mv(y,1))if(y>=INI){t+=m[y]||0;n++}return n?`${a}: ${(t/n).toLocaleString('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1})} al mes`:''}).filter(Boolean).join(' · ');
const nom=(y,o)=>d1(y).toLocaleDateString('es-ES',o).replace('.','').replace(' de ',' ');
function paint(){const H=hoy();if(!fin||fin>H)fin=H;const u=mv(INI,11),f=fin<u?u:fin,M=[...Array(12)].map((_,i)=>mv(f,i-11)),m=C&&C.m,mx=Math.max(1,...M.map(y=>m&&m[y]||0));
 nav.innerHTML=`<div class="gse" role="group" aria-label="Estadísticas">${[['P','Personal'],['C','Casa'],['p','Puntos']].map(([k,n])=>`<button type="button" data-es="${k}" aria-pressed="${ap==='p'?k==='p':k===(G?G.cuenta():'P')}">${n}</button>`).join('')}</div>`;
 gas.hidden=ap!=='g';pun.hidden=ap!=='p';if(ap!=='p')return;
 const fk=document.activeElement&&pun.contains(document.activeElement)?document.activeElement.dataset.pn:null;
 const lc=m?ym(new Date(C.at)):'',md=m?media(m,[...new Set(M.map(y=>y.slice(0,4)))],lc<H?lc:H):'';
 const h=`<div class="ghd"><div class="gn"><button type="button" data-pn="-12" aria-label="Meses anteriores"${M[0]<=INI?' disabled':''}><svg class="fl" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><b aria-live="polite">${nom(M[0],{month:'short',year:'numeric'})} – ${nom(M[11],{month:'short',year:'numeric'})}</b><button type="button" data-pn="12" aria-label="Meses siguientes"${f>=H?' disabled':''}><svg class="fl" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div></div>`
 +(md?`<p class="gno">${md}</p>`:'')
 +(m?`<ul class="pg">${M.map((y,i)=>{const v=m[y]||0;return`<li class="${v?'':'z'}${y===H?' h':''}" data-y="${y}"><b>${v}</b><i style="height:${Math.round(v/mx*190)}px"></i><span>${nom(y,{month:'short'}).slice(0,3)}</span><small>${!i||y.endsWith('-01')?y.slice(0,4):''}</small></li>`}).join('')}</ul>`:'')
 +(err?`<p class="gno" role="alert">${err}${m?' Ves la última copia.':''}</p><button type="button" class="gpb" data-pr style="margin:0">Reintentar</button>`:lee&&!m?'<p class="gno" role="status">Leyendo tu calendario…</p>':'');if(h===vis)return;vis=h;pun.innerHTML=h;
 if(fk){const b=pun.querySelector(`[data-pn="${fk}"]:not(:disabled)`);b&&b.focus({preventScroll:true})}}
/* lee desde INI hasta el mes actual, de 3 en 3 meses y tres lecturas a la vez. Solo vale si llegan todas */
function leer(fz){if(lee)return lee;if(!fz&&(C&&!err&&Date.now()-C.at<120000&&Date.now()>=C.at||ult&&performance.now()-ult<60000))return Promise.resolve();ult=performance.now();const H=hoy(),T=[];for(let y=INI;y<=H;y=mv(y,3))T.push(y);const L=[];
 lee=(async()=>{try{if(navigator.onLine===false)throw{code:'off'};let i=0;const uno=async()=>{while(i<T.length){const y=T[i++],j=await opt.req('/functions/v1/calendario',{from:d1(y).toISOString(),to:d1(mv(y,3)).toISOString()});if(!j||!Array.isArray(j.events))throw{code:j&&j.code};L.push(...j.events)}};await Promise.all([uno(),uno(),uno()]);C={at:Date.now(),m:cuenta(L,H)};LS.set(C);err=''}
 catch(e){const c=e&&e.code;err=c==='no_url'?'Tu Google Calendar no está conectado.':c==='bad_url'?'La dirección de tu Google Calendar ya no funciona.':c==='off'||c==='offline'?'Sin conexión.':'No se ha podido leer tu Google Calendar.'}finally{lee=null;paint()}})();paint();return lee}
const ver=()=>{paint();if(ap==='g')G&&G.show();else leer()};
box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.es){const k=b.dataset.es;if(b.getAttribute('aria-pressed')==='true')return;ap=k==='p'?'p':'g';if(ap==='p')fin=null;else G&&G.cuenta(k);ver();const x=nav.querySelector(`[data-es="${k}"]`);x&&x.focus({preventScroll:true});opt.top&&opt.top()}
 else if(b.dataset.pn){const u=mv(INI,11),H=hoy();fin=mv(fin,+b.dataset.pn);if(fin<u)fin=u;if(fin>H)fin=H;paint()}else if('pr' in b.dataset){err='';leer(true)}});
paint();
return{show:ver,back(){if(ap==='p'){ap='g';ver();return true}return!!(G&&G.back())},pull(){if(ap==='p'&&box.offsetParent)leer()}}};
window.ESTAD.vale=vale;window.ESTAD.cuenta=cuenta;
})();
