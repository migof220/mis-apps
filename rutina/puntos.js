/* Puntos del año, debajo del calendario del mes de Tareas (móvil y ordenador). Su aspecto, en familia.css (.pnt).
   Total por mes de los eventos del calendario cuyo título son solo símbolos. Cada símbolo suma 1 (un emoji de varias piezas es uno), menos los de NO.
   Un evento de varios días cuenta una vez, en el mes en que empieza. Solo lee: usa la función «calendario», que admite como mucho 120 días por lectura. */
(()=>{'use strict';
const NO=['🔴','💦'],INI='2025-06',pad=n=>String(n).padStart(2,'0');
const ym=d=>d.getFullYear()+'-'+pad(d.getMonth()+1),mv=(y,n)=>ym(new Date(+y.slice(0,4),+y.slice(5)-1+n,1)),d1=y=>new Date(+y.slice(0,4),+y.slice(5)-1,1);
const SG=typeof Intl!=='undefined'&&Intl.Segmenter?new Intl.Segmenter('es',{granularity:'grapheme'}):null;
const partes=t=>SG?[...SG.segment(t)].map(x=>x.segment):[...t];
const vale=t=>{t=String(t||'');if(/[\p{L}\p{N}]/u.test(t))return 0;return partes(t).map(x=>x.replace(/[\s\u200B\u2060\uFE0E\uFE0F]/gu,'')).filter(x=>x&&!NO.includes(x)).length};
const cuenta=(L,fin)=>{const S=new Set(),m={};for(const e of L){const y=e.allDay?String(e.start).slice(0,7):ym(new Date(e.start)),k=e.id+'|'+e.start;if(y<INI||y>fin||S.has(k))continue;S.add(k);const v=vale(e.title);if(v)m[y]=(m[y]||0)+v}return m};
/* box: el recuadro. ver(mes): 'AAAA-MM' que se mira, o null con el calendario cerrado; se puede llamar en cada pintado: solo lee al abrirse */
window.PUNTOS=(box,req)=>{
const LS={get:()=>{try{return JSON.parse(localStorage.getItem('tar.pun')||'null')}catch(e){return null}},set:v=>{try{localStorage.setItem('tar.pun',JSON.stringify(v))}catch(e){}}};
let C=LS.get(),mira=null,lee=false,ult=0,vis='';const hoy=()=>ym(new Date());
function paint(){const H=hoy(),a=mira&&mira.slice(0,4),m=C&&C.m,no=!a||a<INI.slice(0,4)||a>H.slice(0,4)||!m&&!lee;box.hidden=no;if(no)return;
 const M=[...Array(12)].map((_,i)=>a+'-'+pad(i+1)),v=y=>m[y]||0;let h='<p role="status">Leyendo tu calendario…</p>';
 /* media: solo meses terminados (también al leer la copia); los que están a 0 cuentan */
 if(m){const at=ym(new Date(C.at)),T=M.filter(y=>y>=INI&&y<(at<H?at:H)),md=T.length?(T.reduce((s,y)=>s+v(y),0)/T.length).toLocaleString('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1})+' al mes':'',mx=Math.max(1,...M.map(v));
  h=`<p><b>Puntos ${a}: ${M.reduce((s,y)=>s+v(y),0)}</b><span>${md}</span></p><ul>${M.map(y=>{const n=y<INI||y>H;return`<li class="${n?'no':''}${y===mira?' on':''}" data-y="${y}">${n?'':`<b>${v(y)}</b><i style="height:${Math.round(v(y)/mx*90)}px"></i>`}<span>${d1(y).toLocaleDateString('es-ES',{month:'short'}).slice(0,3)}</span></li>`}).join('')}</ul>`}
 if(h!==vis)box.innerHTML=vis=h}
/* lee desde INI hasta el mes actual, de 3 en 3 meses y tres lecturas a la vez. Solo vale si llegan todas; si falla, sigue la última copia */
async function leer(){if(lee||navigator.onLine===false||C&&Date.now()-C.at<120000&&Date.now()>=C.at||ult&&performance.now()-ult<60000)return;ult=performance.now();lee=true;paint();const H=hoy(),T=[],L=[];for(let y=INI;y<=H;y=mv(y,3))T.push(y);
 try{let i=0;const uno=async()=>{while(i<T.length){const y=T[i++],j=await req('/functions/v1/calendario',{from:d1(y).toISOString(),to:d1(mv(y,3)).toISOString()});if(!j||!Array.isArray(j.events))throw 0;L.push(...j.events)}};await Promise.all([uno(),uno(),uno()]);C={at:Date.now(),m:cuenta(L,H)};LS.set(C)}catch(e){}lee=false;paint()}
const pull=()=>{if(mira&&!document.hidden&&box.parentNode.offsetParent)leer()};addEventListener('online',pull);document.addEventListener('visibilitychange',pull);
return{ver(y){const abre=y&&!mira;mira=y;paint();if(abre)leer()}}};
})();
