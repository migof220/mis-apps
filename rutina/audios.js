/* Audios: apartado de Tareas y notas, solo con icono (móvil: tareas.html · ordenador: tareas-pc.html). Lo graba la tablet; lo transcribe y resume la tarea diaria de Claude.
   Desde el 23/12/2026 va por días: un resumen (grab_days) y una transcripción seguida con todo lo del día; las grabaciones sueltas, en una carpeta cerrada bajo el resumen.
   Tocar una palabra la reproduce: grab_lines.w = ms desde t en que empieza cada palabra (si falta, se calcula por su posición).
   Datos en Supabase: grab_days, grab_meetings, grab_chunks, grab_lines y el espacio privado «grabaciones». Los permisos los pone la base de datos: solo la cuenta de Miguel.
   Pestaña Hablar no recibe nada de aquí. */
window.AUDIOS=(root,opt)=>{'use strict';
const P0=window.parent,SB='https://ywrysnfdytaavzflxjxj.supabase.co',SBK='sb_publishable_797lmPOIEOpyI-hY2V8GRw_xRFlbqGE';
if(!document.getElementById('audCss')){const s=document.createElement('style');s.id='audCss';s.textContent=`
.au{--ai:light-dark(#111827,#eceef2);--am:light-dark(#5f6673,#a5abb7);--al:light-dark(#e6e8ec,#2a2d34);--ac:light-dark(#fff,#1a1c20);--af:light-dark(#f3f4f6,#24272e);--ar:light-dark(#c0211b,#ff8f86);--ab:light-dark(#1d5fd1,#8fb2ff);--ah:light-dark(#fff3c4,#4a3f1a);color:var(--ai);font-size:var(--t1);line-height:21px;max-width:900px}
.au *{box-sizing:border-box}.au [hidden]{display:none!important}.au button{cursor:pointer;color:inherit;font:inherit;border:0;background:none}.au :focus-visible{outline:3px solid var(--ab);outline-offset:1px}
.au .aq{width:100%;height:42px;border:1px solid var(--al);border-radius:12px;background:var(--atj,var(--ac));color:inherit;font:inherit;font-size:var(--t1);padding:0 12px;margin-bottom:6px}
.au .abx{background:var(--atj,var(--ac));border:1px solid var(--al);border-radius:12px;margin-bottom:8px;overflow:hidden}
.au .ad{padding:6px 12px;font-size:var(--t2);font-weight:800;background:var(--af)}.au .ad::first-letter{text-transform:uppercase}
.au .ait{position:relative;overflow:hidden;border-top:1px solid var(--al)}.au .ad+.ait{border-top:0}
.au .ago{position:relative;display:block;width:100%;min-height:var(--fila);text-align:left;padding:var(--rf) 12px;background:var(--atj,var(--ac));touch-action:pan-y;overflow-wrap:anywhere}.au .ago b{display:block;font-weight:600}.au .ago small,.au .ago time{font-size:var(--t1);color:var(--am);font-variant-numeric:tabular-nums}
.au .fo summary{display:flex;align-items:center;gap:9px;min-height:var(--fila);padding:0 12px;font-weight:700;cursor:pointer;list-style:none}.au .fo summary::-webkit-details-marker{display:none}.au .fo svg{width:19px;height:19px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round}.au .fo summary span{margin-left:auto;font-weight:600;color:var(--am)}.au .fr{display:flex;align-items:center;gap:4px;padding:4px 6px 4px 12px;min-height:46px}.au .fr>span{flex:1;font-variant-numeric:tabular-nums}.au .fr small{color:var(--am);font-size:var(--t1)}.au .fr button{min-height:40px;padding:0 9px;border-radius:10px;font-weight:700;font-size:var(--t1)}.au .fr .ade{color:var(--ar)}.au ::highlight(aud-w){background-color:var(--ab);color:var(--ac)}.au .pl .ln span{cursor:pointer}

.au .em{color:var(--am);padding:14px 12px;margin:0}
.au .abk{min-height:40px;padding:0 10px 0 2px;font-weight:700}.au .adt{padding:12px}.au .ati{margin:0;font-size:var(--t1);line-height:25px;font-weight:800;overflow-wrap:anywhere}.au .me{margin:4px 0 0;color:var(--am);font-size:var(--t1)}.au .adt .ask{padding:10px 0 0}
.au .aac{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.au .aac button{min-height:40px;padding:0 13px;border:1px solid var(--al);border-radius:12px;font-weight:700;font-size:var(--t1)}.au .aac .apr{background:var(--ai);color:var(--ac)}.au .aac .ade{color:var(--ar)}
.au .su{white-space:pre-wrap;overflow-wrap:anywhere;padding:12px}
.au .atr{padding:4px 6px 10px}.au .ln{display:grid;grid-template-columns:72px minmax(0,1fr);gap:8px;padding:5px 6px;border-radius:8px;overflow-wrap:anywhere;content-visibility:auto;contain-intrinsic-size:auto 31px}.au .ln time{color:var(--am);font-size:var(--t2);font-variant-numeric:tabular-nums}.au .on{background:var(--ah)}
.au .sp{display:block;margin:6px 0 0 70px;padding:4px 6px;min-height:32px;font-size:var(--t1);font-weight:700;color:var(--am);text-align:left}.au .ga{margin:10px 0 4px 76px;font-size:var(--t1);color:var(--am)}.au mark{background:var(--ah);color:inherit;border-radius:3px}
.au .apl{position:sticky;bottom:6px;z-index:5;background:var(--atj,var(--ac));border:1px solid var(--al);border-radius:14px;box-shadow:0 4px 18px rgba(0,0,0,.22);padding:6px 10px;display:flex;flex-wrap:wrap;align-items:center;gap:4px;font-variant-numeric:tabular-nums}.au .apl button{min-height:42px;min-width:44px;padding:0 9px;border-radius:12px;font-weight:700;font-size:var(--t1)}.au .apl .pp{background:var(--ai);color:var(--ac);min-width:92px}.au .apl input{flex:1 0 100%;height:30px;margin:0;accent-color:var(--ab)}.au .apt{font-size:var(--t1);color:var(--am);flex:1 0 100%}`;document.head.appendChild(s)}
root.classList.add('au');
const el=(t,p,...k)=>{const e=Object.assign(document.createElement(t),p||{});e.append(...k.filter(x=>x!=null));return e};
const toast=m=>opt.toast(m);
let M=null,D={},cur=null,L=[],C=[],vis=false,ly=0,err=false,ld=null,want=null;

// ---- datos: con la sesión de Mi rutina ----
async function api(p,o={}){const t=P0!==window&&P0.sbTok?await P0.sbTok():null;if(!t)throw'sesion';const r=await fetch(SB+p,{...o,headers:{apikey:SBK,Authorization:'Bearer '+t,...(o.body?{'Content-Type':'application/json'}:{}),...o.headers}});if(!r.ok)throw r.status;return r}
const rows=async p=>{let a=[];for(let i=0;;i+=1000){const j=await(await api('/rest/v1/'+p+'&limit=1000&offset='+i)).json();a=a.concat(j);if(j.length<1000)return a}};
const patch=(m,b)=>api('/rest/v1/grab_meetings?id=eq.'+m.id,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify(b)}).catch(()=>toast('No se ha podido guardar'));

// ---- fechas, siempre en hora de Zúrich ----
const f=(o,d)=>new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Zurich',...o}).format(new Date(d));
const hm=d=>f({hour:'numeric',minute:'2-digit'},d),hms=d=>f({hour:'numeric',minute:'2-digit',second:'2-digit'},d),day=d=>f({weekday:'long',day:'numeric',month:'long',year:'numeric'},d);
const dur=(a,b)=>{const s=Math.round((new Date(b)-new Date(a))/1000);if(s<60)return s+' s';const m=Math.round(s/60);return m<60?m+' min':Math.floor(m/60)+' h '+m%60+' min'};
const day1=k=>f({weekday:'long',day:'numeric',month:'long'},k+'T12:00Z');
const rango=m=>hm(m.started_at)+(m.ended_at?'–'+hm(m.ended_at)+' · '+dur(m.started_at,m.ended_at):' · subiendo');

// ---- esqueleto ----
const q=el('input',{className:'aq',type:'search',placeholder:'Buscar en lo que se dijo',autocomplete:'off'}),ls=el('div'),li=el('div',{},q,ls),de=el('div',{hidden:true});
q.setAttribute('aria-label','Buscar en lo que se dijo');
const b1=el('button',{textContent:'−15 s'}),pp=el('button',{className:'pp',textContent:'Pausa'}),f1=el('button',{textContent:'+15 s'}),sk=el('input',{type:'range',min:0,step:1}),pt=el('span',{className:'apt'}),pl=el('div',{className:'apl',hidden:true},b1,pp,f1,sk,pt);
b1.setAttribute('aria-label','Atrás 15 segundos');f1.setAttribute('aria-label','Adelante 15 segundos');sk.setAttribute('aria-label','Posición');root.replaceChildren(li,de,pl);

// ---- lista ----
async function load(){const[a,b]=await Promise.all([rows('grab_meetings?select=id,started_at,ended_at,status,names&order=started_at.desc'),rows('grab_days?select=day,title,summary&order=day.desc')]);M=a;D={};b.forEach(x=>D[x.day]=x);err=false;if(!q.value.trim())list()}
const deDia=k=>(M||[]).filter(m=>ymd(m.started_at)===k).sort((a,b)=>a.started_at<b.started_at?-1:1),dias=()=>[...new Set((M||[]).map(m=>ymd(m.started_at)))];
const falta=R=>R.some(m=>m.status!=='resumida');
const pend=k=>k===ymd(Date.now())?'Se prepara esta noche':'Se prepara de madrugada';
const tit=k=>D[k]&&D[k].title||(falta(deDia(k))?pend(k):'Sin conversación');
function list(){const K=dias();ls.replaceChildren(K.length?el('div',{className:'abx'},...K.map(k=>{const b=el('button',{className:'ago'},el('b',{textContent:day1(k)[0].toUpperCase()+day1(k).slice(1)}),el('small',{textContent:tit(k)}));b.dataset.k=k;b.onclick=()=>open(k);return el('div',{className:'ait'},b)})):el('p',{className:'em',textContent:!M?err?'Sin conexión':'Cargando…':'Todavía no hay nada'}))}

const ymd=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Zurich',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(d));

// ---- lo que el transcriptor se inventa: se esconde solo al enseñar y al buscar; en la base de datos sigue todo ----
const MUL=/^(?:y+e+a+h*|yep|yup|yes|ye|okay|okey|ok|right|m+|m+h+m*|h+m+|u+h*m*|u+h+u+h+|e+r+m*|o+h+|a+h+|e+h+|h+[aeu]+h*|(?:ha){2,}h?|(?:he){2,}h?|(?:ja){2,}|(?:je){2,}|wow|huh)$/,
 pals=t=>String(t).toLowerCase().normalize('NFC').match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu)||[],
 ES=new Set('de la que el en y los del se las por un para con una su al lo como más pero sus le ya o este sí porque esta entre cuando muy sin sobre también hasta hay donde quien desde todo nos durante todos uno les ni contra otros ese eso ante ellos e esto antes algunos qué unos yo otro otras otra él tanto esa estos mucho quienes nada muchos cual poco ella estar estas algunas algo nosotros mi mis tú te ti tu tus es soy eres somos son era fue ser está están estoy bien vale hola gracias bueno pues entonces así aquí ahí ahora luego claro vamos voy va hacer hace hecho tengo tiene tienes tenemos hemos había quiero puede puedes creo sabes mira oye venga hoy mañana ayer tarde noche casa cosa cosas gente siempre nunca menos dos tres cuatro cinco adiós perdón favor'.split(' ')),
 EN=new Set("the of and to is in it you that was for on are with i they be at one have this from or had by but what all were we when your can said there each which she how their if will up other about out many then them these so some her would make like him into time has look two more write go see way could people my than first been call who its now find down day did get made may part over new take only little work know year back give most very after things our just name good think say great where help much before right too any same tell does three want well also play end put home big us off again well going got really yeah okay thanks thank please sorry hello bye hi yes not don't it's i'm you're we're they're that's there's what's let's can't won't didn't doesn't isn't wasn't i'll we'll i've we've i'd gonna wanna something nothing because maybe sure nice need should here watching why".split(' ')),
 idio=(t,P)=>{if(/[ñáéíóúü¿¡]/i.test(t))return'es';let a=0,b=0;for(const p of P){const q=p.replace('’',"'");if(ES.has(q))a++;if(EN.has(q))b++}return b>a?'en':a>b?'es':''};
/* L: las frases de un rato, por hora. Marca con oc las que no se enseñan: solo muletillas o ruidos, o en inglés, si alrededor (10 minutos antes y después) no hay una reunión en inglés: 300 palabras y el triple que en español, en frases de 3 o más. En la duda, se enseña */
function filtra(L){let a=0,b=0,en=0,es=0;const X=L.map(l=>{const P=pals(l.txt),k=idio(l.txt,P);return{t:+new Date(l.t),k,n:P.length>2?P.length:0,r:P.every(p=>MUL.test(p))}}),s=(x,z)=>{if(x.k==='en')en+=z*x.n;else if(x.k==='es')es+=z*x.n};
 X.forEach((x,i)=>{while(b<X.length&&X[b].t<=x.t+6e5)s(X[b++],1);while(X[a].t<x.t-6e5)s(X[a++],-1);L[i].oc=(x.r||x.k==='en')&&!(en>=300&&en>=3*es)});return L}
/* al buscar: de las dudosas se lee también lo de alrededor */
async function limpias(r){const D=r.filter(l=>{const P=pals(l.txt);return P.every(p=>MUL.test(p))||idio(l.txt,P)==='en'});if(!D.length)return r;
 const V=[];D.map(l=>+new Date(l.t)).sort((a,b)=>a-b).forEach(t=>{const u=V[V.length-1];if(u&&t-6e5<=u[1])u[1]=t+6e5;else V.push([t-6e5,t+6e5])});const oc=new Set(),iso=t=>new Date(t).toISOString();
 for(let i=0;i<V.length;i+=25){const W=filtra(await rows('grab_lines?select=meeting_id,n,t,txt&or=('+V.slice(i,i+25).map(v=>`and(t.gte.${iso(v[0])},t.lte.${iso(v[1])})`).join(',')+')&order=t,meeting_id,n'));W.forEach(l=>{if(l.oc)oc.add(l.meeting_id+'@'+l.n)})}
 return r.filter(l=>!oc.has(l.meeting_id+'@'+l.n))}

// ---- buscar ----
let qt=0,qn=0;q.addEventListener('input',()=>{clearTimeout(qt);qt=setTimeout(find,300)});
async function find(){const v0=q.value.trim(),n=++qn;if(v0.length<2)return list();
 try{const v=encodeURIComponent('"*'+v0.replace(/[%_*"\\]/g,'_')+'*"'),r=await limpias(await(await api('/rest/v1/grab_lines?select=meeting_id,n,t,txt&txt=ilike.'+v+'&order=t.desc&limit=200')).json());if(n!==qn)return;
  const o=[];let k='',bx;
  for(const l of r){const m=(M||[]).find(x=>x.id===l.meeting_id);if(!m)continue;const g=ymd(m.started_at);if(k!==g){k=g;o.push(bx=el('div',{className:'abx'},el('div',{className:'ad',textContent:day1(g)})))}
   const b=el('button',{className:'ago'},el('time',{textContent:hms(l.t)+'  '}),hl(l.txt,v0));b.onclick=()=>open(g,m.id+'@'+l.n);bx.append(el('div',{className:'ait'},b))}
  ls.replaceChildren(...(o.length?o:[el('p',{className:'em',textContent:'No aparece'})]))}catch(e){if(n===qn)ls.replaceChildren(el('p',{className:'em',textContent:'No se ha podido buscar'}))}}
function hl(t,s0){const s=document.createDocumentFragment(),a=t.toLowerCase(),b=s0.toLowerCase();let i=0;for(let j;b&&(j=a.indexOf(b,i))>=0;i=j+b.length)s.append(t.slice(i,j),el('mark',{textContent:t.slice(j,j+b.length)}));s.append(t.slice(i));return s}

// ---- un día ----
const who=l=>l.speaker?((cur.R.find(m=>m.id===l.meeting_id).names||{})[l.speaker]||l.speaker):'';
function close(){stop();cur=null;de.hidden=true;li.hidden=false;de.replaceChildren();opt.scroll().scrollTop=ly}
const bkB=()=>el('button',{className:'abk',innerHTML:'<svg class="fl" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Volver',onclick:close});
// k: día AAAA-MM-DD o id de una grabación (abre su día); at: '<id>@<n>', una frase
async function open(k,at){const m0=(M||[]).find(x=>x.id===k);if(m0)k=ymd(m0.started_at);const R=deDia(k);if(!R.length){toast('Ya no está');return}if(li.hidden===false)ly=opt.scroll().scrollTop;
 stop();const c0=cur={k,R,started_at:R[0].started_at,ended_at:R.reduce((a,m)=>m.ended_at&&(!a||m.ended_at>a)?m.ended_at:a,null)};li.hidden=true;de.hidden=false;de.replaceChildren(bkB(),el('p',{className:'em',textContent:'Cargando…'}));opt.scroll().scrollTop=0;
 try{const a=[],b=[];for(let i=0;i<R.length;i+=60){const ids='&meeting_id=in.('+R.slice(i,i+60).map(m=>m.id).join(',')+')';const[x,y]=await Promise.all([rows('grab_lines?select=meeting_id,n,t,speaker,txt,dur,w'+ids+'&order=t,meeting_id,n'),rows('grab_chunks?select=meeting_id,seq,path,idx,deleted_at'+ids+'&order=meeting_id,seq')]);a.push(...x);b.push(...y)}
  if(cur!==c0)return;L=filtra(a.sort((x,y)=>new Date(x.t)-new Date(y.t)));/* un enlace a una frase escondida la enseña */L.forEach(l=>{if(l.meeting_id+'@'+l.n===at)l.oc=false});C=b.filter(c=>!c.deleted_at&&c.idx&&c.idx.length).sort((x,y)=>t0(x)-t0(y));segs()}catch(e){if(cur===c0)de.replaceChildren(bkB(),el('p',{className:'em',textContent:'No se ha podido cargar'}));return}
 draw();if(at){const i=L.findIndex(l=>l.meeting_id+'@'+l.n===at),r=lit(i);if(r)r.scrollIntoView({block:'center'})}}
function draw(){const k=cur.k,R=cur.R,s=D[k]&&D[k].summary,hay=new Set(C.map(c=>c.meeting_id)),ac=el('div',{className:'aac'});
 if(C.length&&G.length)ac.append(el('button',{className:'apr',textContent:'Escuchar todo',onclick:()=>{SI=false;play(G[0].a)}}));
 const ver=L.filter(l=>!l.oc);if(ver.length)ac.append(el('button',{textContent:'Copiar texto',onclick:async()=>{try{await navigator.clipboard.writeText(day(k+'T12:00Z')+'\n\n'+(s?s+'\n\n':'')+ver.map(l=>'['+hms(l.t)+'] '+(who(l)?who(l)+': ':'')+l.txt).join('\n'));toast('Copiado')}catch(e){toast('No se ha podido copiar')}}}));
 const hd=el('div',{className:'abx adt'},el('h3',{className:'ati',textContent:D[k]&&D[k].title||day1(k)[0].toUpperCase()+day1(k).slice(1)}),D[k]&&D[k].title?el('p',{className:'me',textContent:day1(k)}):null,falta(R)?el('p',{className:'me',textContent:s?'Falta por añadir lo último. '+pend(k)+'.':pend(k)+'.'}):null,ac.firstChild?ac:null);
 const tr=el('div',{className:'abx atr'+(C.length?' pl':'')});let p=null,t9=0,mt=null;
 L.forEach((l,i)=>{if(l.oc)return;const t=+new Date(l.t);if(t9&&(t-t9>6e5||mt!==l.meeting_id)){if(t-t9>6e4)tr.append(el('div',{className:'ga',textContent:'Pausa de '+Math.round((t-t9)/6e4)+' min'}));p=null}t9=t;mt=l.meeting_id;
  if(l.speaker&&l.speaker!==p){p=l.speaker;tr.append(el('button',{className:'sp',textContent:who(l),ariaLabel:who(l)+', cambiar nombre',onclick:()=>ren(l)}))}
  const r=el('div',{className:'ln'},el('time',{textContent:hms(l.t)}),el('span',{textContent:l.txt}));r.dataset.i=i;if(hay.has(l.meeting_id))r.onclick=e=>{if(!String(getSelection())){SI=false;play(tocada(e,r,l))}};tr.append(r)});
 const n=R.length,fo=el('details',{className:'abx fo'},el('summary',{},el('i'),'Audios',el('span',{textContent:n})),...R.map(m=>el('div',{className:'ait'},el('div',{className:'fr'},el('span',{textContent:rango(m)}),hay.has(m.id)?el('button',{textContent:'Oír',ariaLabel:'Oír la de las '+hm(m.started_at),onclick:()=>{const c=C.find(c=>c.meeting_id===m.id);SI=!con(m.id);play(t0(c))}}):el('small',{textContent:m.status==='subiendo'?'':'audio borrado'}),el('button',{className:'ade',textContent:'Borrar',ariaLabel:'Borrar la de las '+hm(m.started_at),onclick:()=>del(m)})))));
 fo.querySelector('i').outerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.500h6l2 2.500h10v10H3z"/></svg>';fo.open=!!cur.fo;fo.ontoggle=()=>{if(cur)cur.fo=fo.open};
 de.replaceChildren(bkB(),hd,...(s?[el('div',{className:'abx su',textContent:s})]:[]),fo,...(ver.length?[tr]:L.length?[el('p',{className:'em',textContent:'Ninguna frase que enseñar: solo hay ruidos o palabras sueltas en inglés.'})]:[]))}
// la palabra tocada -> su hora exacta
const RW=/\S+/g,pal=l=>l.pal||(l.pal=[...l.txt.matchAll(RW)].map(x=>[x.index,x.index+x[0].length]));
function tw(l,i){const P=pal(l),t=+new Date(l.t);return l.w&&l.w.length===P.length?t+l.w[i]:t+(P[i]?P[i][0]:0)/Math.max(1,l.txt.length)*Math.max(0,(l.dur||1500)-500)}
function tocada(e,r,l){const x=r.lastChild.firstChild;let o=null;if(document.caretPositionFromPoint){const c=document.caretPositionFromPoint(e.clientX,e.clientY);if(c&&c.offsetNode===x)o=c.offset}else if(document.caretRangeFromPoint){const c=document.caretRangeFromPoint(e.clientX,e.clientY);if(c&&c.startContainer===x)o=c.startOffset}
 if(o==null)return+new Date(l.t);const P=pal(l);let i=P.findIndex(p=>o<=p[1]);if(i<0)i=P.length-1;return tw(l,i)-(i?120:0)}
function ren(l){const m=cur.R.find(x=>x.id===l.meeting_id),s=l.speaker,v=prompt('¿Quién es '+who(l)+'?',(m.names||{})[s]||'');if(v===null)return;const n={...m.names};v.trim()?n[s]=v.trim().slice(0,60):delete n[s];m.names=n;patch(m,{names:n});const S=opt.scroll(),y=S.scrollTop;draw();S.scrollTop=y}
async function del(m){if(!confirm('¿Borrar la de las '+rango(m)+'? Se borran su audio y su texto. No se puede deshacer.'))return;const k=ymd(m.started_at);
 try{const p=(await rows('grab_chunks?select=path,deleted_at&meeting_id=eq.'+m.id+'&order=seq')).filter(c=>!c.deleted_at).map(c=>c.path);
  for(let i=0;i<p.length;i+=100){const x=p.slice(i,i+100),r=await(await api('/storage/v1/object/grabaciones',{method:'DELETE',body:JSON.stringify({prefixes:x})})).json();if(r.length!==x.length)throw'audio'}
  const r=await(await api('/rest/v1/grab_meetings?id=eq.'+m.id,{method:'DELETE',headers:{Prefer:'return=representation'}})).json();if(!r.length)throw'fila';
  M=M.filter(x=>x.id!==m.id);stop();if(!deDia(k).length){if(D[k]){await api('/rest/v1/grab_days?day=eq.'+k,{method:'DELETE'});delete D[k]}close()}else{const S=opt.scroll(),y=S.scrollTop;cur.R=deDia(k);L=L.filter(l=>l.meeting_id!==m.id);C=C.filter(c=>c.meeting_id!==m.id);segs();draw();S.scrollTop=y}
  list()}catch(e){toast('No se ha podido borrar. Inténtalo otra vez.')}}

// ---- escuchar: se descodifica cada trozo para poder saltar al segundo exacto ----
let AC=null,src=null,P=null,bufs={},pid=0;
const buf=c=>bufs[c.path]=bufs[c.path]||(async()=>AC.decodeAudioData(await(await api('/storage/v1/object/authenticated/grabaciones/'+c.path)).arrayBuffer()))().catch(e=>{delete bufs[c.path];throw e});
const t0=c=>c.idx[0][1],offs=(c,t)=>{let i=0;c.idx.forEach((x,k)=>{if(x[1]<=t)i=k});const p=c.idx[i],q=c.idx[i+1],o=p[0]/16000+(t-p[1])/1000;/* en un hueco sin guardar: el siguiente tramo */return q?Math.min(o,q[0]/16000):o},wall=(c,o)=>{let p=c.idx[0];for(const x of c.idx)if(x[0]/16000<=o)p=x;return p[1]+(o-p[0]/16000)*1000};
// tramos con voz: cada frase con un poco de margen; los que están a menos de 1,5 s se juntan
let G=[],SI=false;try{localStorage.removeItem('aud.si')}catch(e){}const mmss=x=>{const s=Math.round(x/1000),h=Math.floor(s/3600);return(h?h+':'+String(Math.floor(s%3600/60)).padStart(2,'0'):Math.floor(s/60))+':'+String(s%60).padStart(2,'0')};
function segs(){G=[];G.len=0;for(const l of L){const t=+new Date(l.t),a=t-400,b=t+(l.dur||Math.max(1500,l.txt.length*75))+600,p=G[G.length-1];if(p&&a-p.b<1500)p.b=Math.max(p.b,b);else G.push({a,b})}G.forEach(g=>{g.p=G.len;G.len+=g.b-g.a})}
/* v254: siempre sin silencios. SI, solo mientras suena una grabación sin texto: se oye entera, y al pasar a una con texto se quita */
const cut=()=>!SI&&G.length>0,con=id=>L.some(l=>l.meeting_id===id),ent=t=>{if(SI){let i=0;C.forEach((c,k)=>{if(t0(c)<=t)i=k});if(con(C[i].meeting_id))SI=false}play(t)};
// posición dentro de lo que se escucha <-> hora real
const all0=()=>t0(C[0]),pos=t=>{if(!cut())return t-all0();let p=0;for(const g of G){if(t<g.a)break;p=g.p+Math.min(t,g.b)-g.a}return p},at=p=>{if(!cut())return all0()+p;let g=G[0];for(const x of G)if(x.p<=p)g=x;return Math.min(g.a+p-g.p,g.b)},tot=()=>cut()?G.len:Math.max(1,+new Date(cur.ended_at||L.length&&L[L.length-1].t||all0()+6e5)-all0());
async function play(t){last=t;let g=null;if(cut()){g=G.find(x=>x.b>t+30);if(!g)return stop();t=Math.max(t,g.a)}
 const id=++pid;AC=AC||new AudioContext({sampleRate:16000});AC.resume();if(src){src.onended=null;src.stop();src=null}P=null;
 let i=0;C.forEach((c,k)=>{if(t0(c)<=t)i=k});pl.hidden=false;pp.textContent='Cargando';
 try{const c=C[i],b=await buf(c);if(id!==pid)return;Object.keys(bufs).forEach(k=>{if(k!==c.path&&k!==(C[i+1]||{}).path)delete bufs[k]});const o=Math.max(0,offs(c,t));if(o>=b.duration-.05){if(C[i+1])return ent(t0(C[i+1]));return stop()}
  src=AC.createBufferSource();src.buffer=b;const v=AC.createGain(),s=AC.currentTime+.02,left=b.duration-o,d=g?Math.min(left,(g.b-t)/1000):left;src.connect(v);v.connect(AC.destination);
  if(g){v.gain.setValueAtTime(0,s);v.gain.linearRampToValueAtTime(1,s+.015);v.gain.setValueAtTime(1,s+Math.max(.02,d-.03));v.gain.linearRampToValueAtTime(0,s+Math.max(.03,d))}
  P={c,o,s,d};src.onended=()=>{if(id!==pid)return;if(g&&d<left)play(g.b);else C[i+1]?ent(Math.max(t0(C[i+1]),t+1)):stop()};src.start(s,o,d);pp.textContent='Pausa';if(C[i+1])buf(C[i+1]).catch(()=>{})}
 catch(e){if(id===pid){pp.textContent='Reintentar';pt.textContent='No se ha podido cargar el audio'}}}
let last=0;const now=()=>P?wall(P.c,P.o+Math.max(0,Math.min(P.d,AC.currentTime-P.s))):0;
function stop(){pid++;if(src){src.onended=null;try{src.stop()}catch(e){}src=null}P=null;bufs={};pl.hidden=true;lit(-1);mw()}
pp.onclick=()=>{if(!P){if(pp.textContent==='Reintentar')play(last);return}if(AC.state==='running'){AC.suspend();pp.textContent='Seguir'}else{AC.resume();pp.textContent='Pausa'}};
const jump=d=>{if(!P)return;const p=pos(now())+d;if(p>=tot())return stop();ent(at(Math.max(0,p)))};b1.onclick=()=>jump(-15e3);f1.onclick=()=>jump(15e3);
let drag=false;sk.oninput=()=>{drag=true;pt.textContent=mmss(+sk.value)+' / '+mmss(tot())};sk.onchange=()=>{drag=false;ent(at(+sk.value))};
let on=-1;function lit(i){const a=de.querySelector('.ln.on');if(a)a.classList.remove('on');on=i;const r=de.querySelector('[data-i="'+i+'"]');if(r)r.classList.add('on');return r}
const HL=window.Highlight&&window.CSS&&CSS.highlights,mw=(l,r,t)=>{if(!HL)return;CSS.highlights.delete('aud-w');if(!l||!r)return;const W=pal(l);let i=0;while(i+1<W.length&&tw(l,i+1)<=t+130)i++;if(!W[i])return;const g=new Range(),x=r.lastChild.firstChild;g.setStart(x,W[i][0]);g.setEnd(x,W[i][1]);CSS.highlights.set('aud-w',new Highlight(g))};
setInterval(()=>{if(!P||AC.state!=='running')return;const t=now();if(!drag){sk.max=tot();sk.value=pos(t);pt.textContent=hms(t)+' · '+mmss(pos(t))+' / '+mmss(tot())}let i=-1;for(let k=0;k<L.length&&+new Date(L[k].t)<=t+150;k++)if(!L[k].oc)i=k;if(i>=0&&i!==on){const r=lit(i),b=r.getBoundingClientRect();if(b.top<70||b.bottom>innerHeight-150)r.scrollIntoView({block:'center'})}if(i>=0)mw(L[i],de.querySelector('.ln.on'),t)},120);

// ---- al día: al entrar, al volver y cada minuto (nunca escuchando ni escribiendo) ----
async function fresh(){if(ld||!vis||document.hidden||P||root.contains(document.activeElement)&&/INPUT|TEXTAREA/.test(document.activeElement.tagName)&&document.activeElement!==q)return;const o=cur,h=o&&JSON.stringify([D[o.k],o.R.map(m=>[m.id,m.status])]);
 ld=load();try{await ld;if(o&&cur===o){const R=deDia(o.k);if(!R.length)close();else if(JSON.stringify([D[o.k],R.map(m=>[m.id,m.status])])!==h)open(o.k);else o.R=R}}catch(e){err=true;if(!M)list()}finally{ld=null}
 if(want&&M){const w=want;want=null;open(...w)}}
setInterval(fresh,6e4);document.addEventListener('visibilitychange',fresh);addEventListener('online',fresh);

// ---- limpieza de la web antigua (/grabadora/, quitada el 23/12/2026): su copia sin conexión, su sesión y su almacén, este solo si no queda nada por subir ----
async function old(){try{if(localStorage.getItem('aud.old'))return;for(const r of await navigator.serviceWorker.getRegistrations())if(/\/grabadora\/$/.test(r.scope))await r.unregister();for(const k of await caches.keys())if(k.startsWith('grabadora-'))await caches.delete(k);['grab.k','grab.s','grab.si'].forEach(k=>localStorage.removeItem(k));
 const has=(await indexedDB.databases()).some(d=>d.name==='grabadora');if(has){const n=await new Promise((s,x)=>{const r=indexedDB.open('grabadora');r.onerror=x;r.onsuccess=()=>{const d=r.result,S=['meet','chunk','part'].filter(k=>d.objectStoreNames.contains(k));if(!S.length){d.close();return s(0)}const t=d.transaction(S),c=S.map(k=>t.objectStore(k).count());t.oncomplete=()=>{d.close();s(c.reduce((a,b)=>a+b.result,0))};t.onerror=x}});
  if(n){toast('En este equipo queda algo grabado con la web antigua sin subir. Díselo a Claude.');return}indexedDB.deleteDatabase('grabadora')}localStorage.setItem('aud.old','1')}catch(e){}}

return{show(){if(vis)return;vis=true;if(!M)list();fresh();setTimeout(old,3000)},hide(){if(!vis)return;vis=false;stop()},back(){if(cur){close();return true}if(q.value){q.value='';qn++;list();return true}return false},
 // enlace del correo: …/rutina/#au=AAAA-MM-DD (o el id de una grabación, y @<frase>)
 open(id,n){want=[id,n==null?null:id+'@'+n];if(vis)fresh()}}};
