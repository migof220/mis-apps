/* Audios: apartado de Tareas y notas, solo con icono (móvil: tareas.html · ordenador: tareas-pc.html). Lo graba la tablet; lo transcribe y resume la tarea diaria de Claude.
   Desde el 23/12/2026 va por días: un resumen (grab_days) y una transcripción seguida con todo lo del día; las grabaciones sueltas, en una carpeta cerrada bajo el resumen.
   Tocar una palabra la reproduce: grab_lines.w = ms desde t en que empieza cada palabra (si falta, se calcula por su posición).
   Datos en Supabase: grab_days, grab_meetings, grab_chunks, grab_lines y el espacio privado «grabaciones». Los permisos los pone la base de datos: solo la cuenta de Miguel.
   Pestaña Hablar no recibe nada de aquí. */
window.AUDIOS=(root,opt)=>{'use strict';
const P0=window.parent,SB='https://ywrysnfdytaavzflxjxj.supabase.co',SBK='sb_publishable_797lmPOIEOpyI-hY2V8GRw_xRFlbqGE';
if(!document.getElementById('audCss')){const s=document.createElement('style');s.id='audCss';s.textContent=`
.au{--ai:light-dark(#111827,#eceef2);--am:light-dark(#5f6673,#a5abb7);--al:light-dark(#e6e8ec,#2a2d34);--ac:light-dark(#fff,#1a1c20);--af:light-dark(#f3f4f6,#24272e);--ar:light-dark(#c0211b,#ff8f86);--ab:light-dark(#1d5fd1,#8fb2ff);--ah:light-dark(#fff3c4,#4a3f1a);color:var(--ai);font-size:15px;line-height:21px;max-width:900px}
.au *{box-sizing:border-box}.au [hidden]{display:none!important}.au button{cursor:pointer;color:inherit;font:inherit;border:0;background:none}.au :focus-visible{outline:3px solid var(--ab);outline-offset:1px}
.au .aq{width:100%;height:42px;border:1px solid var(--al);border-radius:12px;background:var(--ac);color:inherit;font:inherit;font-size:16px;padding:0 12px;margin-bottom:6px}
.au .abx{background:var(--ac);border:1px solid var(--al);border-radius:12px;margin-bottom:8px;overflow:hidden}
.au .acal{padding:4px 6px 6px;touch-action:pan-y;user-select:none;-webkit-user-select:none}.au .ach{display:flex;align-items:center}.au .ach b{flex:1;padding-left:6px;font-size:15.5px;font-weight:800}.au .ach b::first-letter{text-transform:uppercase}.au .ach button{min-width:42px;height:38px;padding:0 8px;font-size:14px;font-weight:600;border-radius:10px}.au .ach .ar{font-size:22px}
.au .acg{display:grid;grid-template-columns:repeat(7,1fr);text-align:center}.au .acg>span{font-size:12.5px;color:var(--am)}.au .acg button{height:42px;padding:0;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:14.5px;color:var(--am);font-variant-numeric:tabular-nums}
.au .acg .has{color:var(--ai);font-weight:700}.au .acg b{font-weight:inherit;min-width:24px;line-height:24px;border-radius:12px}.au .acg .t b{background:var(--ai);color:var(--ac);font-weight:700}.au .acg [aria-pressed=true]{background:var(--ah)}.au .acg i{display:flex;gap:3px;height:5px}.au .acg u{width:5px;height:5px;border-radius:3px;background:var(--ab)}
.au .ad{padding:6px 12px;font-size:13px;font-weight:800;background:var(--af)}.au .ad::first-letter{text-transform:uppercase}
.au .ait{position:relative;overflow:hidden;border-top:1px solid var(--al)}.au .ad+.ait{border-top:0}
.au .ago{position:relative;display:block;width:100%;min-height:44px;text-align:left;padding:8px 12px;background:var(--ac);touch-action:pan-y;overflow-wrap:anywhere}.au .ago b{display:block;font-weight:600}.au .ago small,.au .ago time{font-size:13.5px;color:var(--am);font-variant-numeric:tabular-nums}
.au .fo summary{display:flex;align-items:center;gap:9px;min-height:46px;padding:0 12px;font-weight:700;cursor:pointer;list-style:none}.au .fo summary::-webkit-details-marker{display:none}.au .fo svg{width:19px;height:19px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round}.au .fo summary span{margin-left:auto;font-weight:600;color:var(--am)}.au .fr{display:flex;align-items:center;gap:4px;padding:4px 6px 4px 12px;min-height:46px}.au .fr>span{flex:1;font-variant-numeric:tabular-nums}.au .fr small{color:var(--am);font-size:13.5px}.au .fr button{min-height:40px;padding:0 9px;border-radius:10px;font-weight:700;font-size:14px}.au .fr .ade{color:var(--ar)}.au ::highlight(aud-w){background-color:var(--ab);color:var(--ac)}.au .pl .ln span{cursor:pointer}
.au .ask{position:relative;display:flex;align-items:center;gap:6px;padding:0 12px 8px;background:var(--ac);font-size:14px;color:var(--am)}.au .ask span{margin-right:4px}.au .ask button{min-width:50px;min-height:38px;border-radius:12px;background:var(--af);color:var(--ai);font-weight:600}.au .ask [aria-pressed=true]{background:var(--ai);color:var(--ac)}
.au .em{color:var(--am);padding:14px 12px;margin:0}
.au .abk{min-height:40px;padding:0 10px 0 2px;font-weight:700}.au .adt{padding:12px}.au .ati{margin:0;font-size:19px;line-height:25px;font-weight:800;overflow-wrap:anywhere}.au .me{margin:4px 0 0;color:var(--am);font-size:14px}.au .adt .ask{padding:10px 0 0}
.au .aac{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.au .aac button{min-height:40px;padding:0 13px;border:1px solid var(--al);border-radius:12px;font-weight:700;font-size:14px}.au .aac .apr{background:var(--ai);color:var(--ac)}.au .aac .ade{color:var(--ar)}
.au .su{white-space:pre-wrap;overflow-wrap:anywhere;padding:12px}
.au .atr{padding:4px 6px 10px}.au .ln{display:grid;grid-template-columns:62px minmax(0,1fr);gap:8px;padding:5px 6px;border-radius:8px;overflow-wrap:anywhere;content-visibility:auto;contain-intrinsic-size:auto 31px}.au .ln time{color:var(--am);font-size:13px;font-variant-numeric:tabular-nums}.au .on{background:var(--ah)}
.au .sp{display:block;margin:6px 0 0 70px;padding:4px 6px;min-height:32px;font-size:13.5px;font-weight:700;color:var(--am);text-align:left}.au .ga{margin:10px 0 4px 76px;font-size:13.5px;color:var(--am)}.au mark{background:var(--ah);color:inherit;border-radius:3px}
.au .apl{position:sticky;bottom:6px;z-index:5;background:var(--ac);border:1px solid var(--al);border-radius:14px;box-shadow:0 4px 18px rgba(0,0,0,.22);padding:6px 10px;display:flex;flex-wrap:wrap;align-items:center;gap:4px;font-variant-numeric:tabular-nums}.au .apl button{min-height:42px;min-width:44px;padding:0 9px;border-radius:12px;font-weight:700;font-size:14px}.au .apl .pp{background:var(--ai);color:var(--ac);min-width:92px}.au .apl input{flex:1 0 100%;height:30px;margin:0;accent-color:var(--ab)}.au .apt{font-size:13.5px;color:var(--am);flex:1 0 100%}.au .asi{margin-left:auto}.au .asi[aria-pressed=true]{background:var(--ah)}`;document.head.appendChild(s)}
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
const q=el('input',{className:'aq',type:'search',placeholder:'Buscar en lo que se dijo',autocomplete:'off'}),cb=el('b'),ch=el('button',{textContent:'Hoy'}),cp=el('button',{className:'ar',textContent:'‹'}),cn=el('button',{className:'ar',textContent:'›'}),cg=el('div',{className:'acg'}),cal=el('div',{className:'abx acal'},el('div',{className:'ach'},cb,ch,cp,cn),cg),ls=el('div'),li=el('div',{},q,cal,ls),de=el('div',{hidden:true});
q.setAttribute('aria-label','Buscar en lo que se dijo');cp.setAttribute('aria-label','Mes anterior');cn.setAttribute('aria-label','Mes siguiente');cb.setAttribute('aria-live','polite');
const b1=el('button',{textContent:'−15 s'}),pp=el('button',{className:'pp',textContent:'Pausa'}),f1=el('button',{textContent:'+15 s'}),si=el('button',{className:'asi',textContent:'Con silencios'}),sk=el('input',{type:'range',min:0,step:1}),pt=el('span',{className:'apt'}),pl=el('div',{className:'apl',hidden:true},b1,pp,f1,si,sk,pt);
b1.setAttribute('aria-label','Atrás 15 segundos');f1.setAttribute('aria-label','Adelante 15 segundos');sk.setAttribute('aria-label','Posición');root.replaceChildren(li,de,pl);

// ---- lista ----
async function load(){const[a,b]=await Promise.all([rows('grab_meetings?select=id,started_at,ended_at,status,names,dudosa,util&order=started_at.desc'),rows('grab_days?select=day,title,summary&order=day.desc')]);M=a;D={};b.forEach(x=>D[x.day]=x);err=false;if(!q.value.trim())list()}
const deDia=k=>(M||[]).filter(m=>ymd(m.started_at)===k).sort((a,b)=>a.started_at<b.started_at?-1:1),dias=()=>[...new Set((M||[]).map(m=>ymd(m.started_at)))];
const falta=R=>R.some(m=>m.status!=='resumida');
const pend=k=>k===ymd(Date.now())&&+f({hour:'2-digit',hourCycle:'h23'},Date.now())<21?'Se prepara hoy a las 20:45':'Se prepara a las 20:45';
const tit=k=>D[k]&&D[k].title||(falta(deDia(k))?pend(k):'Sin conversación');
function list(){pcal();const K=dias();ls.replaceChildren(K.length?el('div',{className:'abx'},...K.map(k=>{const b=el('button',{className:'ago'},el('b',{textContent:day1(k)[0].toUpperCase()+day1(k).slice(1)}),el('small',{textContent:tit(k)}));b.dataset.k=k;b.onclick=()=>open(k);return el('div',{className:'ait'},b)})):el('p',{className:'em',textContent:!M?err?'Sin conexión':'Cargando…':'Todavía no hay nada'}))}
// ¿Es útil? Miguel contesta y sus respuestas sirven para decidir qué hacer con las que casi no tienen texto. Tocar otra vez la quita.
function ask(m){const d=el('div',{className:'ask'},el('span',{textContent:'¿Es útil?'}),...[['Sí',true],['No',false]].map(([t,v])=>{const b=el('button',{textContent:t});b.dataset.v=v;b.onclick=()=>{m.util=m.util===v?null:v;const x=M.find(y=>y.id===m.id);if(x)x.util=m.util;patch(m,{util:m.util});root.querySelectorAll('.ask[data-m="'+m.id+'"]').forEach(e=>askP(e,m))};return b}));d.dataset.m=m.id;askP(d,m);return d}
const askP=(d,m)=>d.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',m.util!=null&&String(m.util)===b.dataset.v));

// ---- calendario: un punto en los días con algo; tocarlo abre ese día ----
const ymd=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Zurich',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(d));
let mon=ymd(Date.now()).slice(0,7);
function pcal(){const[y,m]=mon.split('-').map(Number),n=new Date(Date.UTC(y,m,0)).getUTCDate(),off=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7,hoy=ymd(Date.now()),N=new Set(dias());

 cb.textContent=f({month:'long'},mon+'-15T12:00Z')+' '+y;
 const o=[...'LMXJVSD'].map(x=>el('span',{textContent:x,ariaHidden:'true'}));for(let i=0;i<off;i++)o.push(el('span'));
 for(let d=1;d<=n;d++){const k=mon+'-'+String(d).padStart(2,'0'),c=N.has(k),b=el('button',{className:(k===hoy?'t ':'')+(c?'has':'')},el('b',{textContent:d}),el('i',{},...c?[el('u')]:[]));
  b.dataset.d=k;b.disabled=!c;b.setAttribute('aria-label',f({weekday:'long',day:'numeric',month:'long'},k+'T12:00Z'));o.push(b)}
 cg.replaceChildren(...o)}
const goM=d=>{const[y,m]=mon.split('-').map(Number);mon=new Date(Date.UTC(y,m-1+d,1)).toISOString().slice(0,7);pcal()};
cp.onclick=()=>goM(-1);cn.onclick=()=>goM(1);ch.onclick=()=>{mon=ymd(Date.now()).slice(0,7);pcal()};
let sx=null,sw=0;cal.addEventListener('pointerdown',e=>{sw=0;sx=e.pointerType==='touch'?[e.clientX,e.clientY]:null});
cal.addEventListener('pointerup',e=>{if(!sx)return;const x=e.clientX-sx[0],y=e.clientY-sx[1];sx=null;if(Math.abs(x)>50&&Math.abs(x)>2*Math.abs(y)){sw=Date.now();goM(x<0?1:-1)}});
cg.addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b||Date.now()-sw<400)return;open(b.dataset.d)});

// ---- buscar ----
let qt=0,qn=0;q.addEventListener('input',()=>{clearTimeout(qt);qt=setTimeout(find,300)});
async function find(){const v0=q.value.trim(),n=++qn;if(v0.length<2)return list();
 try{const v=encodeURIComponent('"*'+v0.replace(/[%_*"\\]/g,'_')+'*"'),r=await(await api('/rest/v1/grab_lines?select=meeting_id,n,t,txt&txt=ilike.'+v+'&order=t.desc&limit=200')).json();if(n!==qn)return;
  const o=[];let k='',bx;
  for(const l of r){const m=(M||[]).find(x=>x.id===l.meeting_id);if(!m)continue;const g=ymd(m.started_at);if(k!==g){k=g;o.push(bx=el('div',{className:'abx'},el('div',{className:'ad',textContent:day1(g)})))}
   const b=el('button',{className:'ago'},el('time',{textContent:hms(l.t)+'  '}),hl(l.txt,v0));b.onclick=()=>open(g,m.id+'@'+l.n);bx.append(el('div',{className:'ait'},b))}
  ls.replaceChildren(...(o.length?o:[el('p',{className:'em',textContent:'No aparece'})]))}catch(e){if(n===qn)ls.replaceChildren(el('p',{className:'em',textContent:'No se ha podido buscar'}))}}
function hl(t,s0){const s=document.createDocumentFragment(),a=t.toLowerCase(),b=s0.toLowerCase();let i=0;for(let j;b&&(j=a.indexOf(b,i))>=0;i=j+b.length)s.append(t.slice(i,j),el('mark',{textContent:t.slice(j,j+b.length)}));s.append(t.slice(i));return s}

// ---- un día ----
const who=l=>l.speaker?((cur.R.find(m=>m.id===l.meeting_id).names||{})[l.speaker]||l.speaker):'';
function close(){stop();cur=null;de.hidden=true;li.hidden=false;de.replaceChildren();opt.scroll().scrollTop=ly}
const bkB=()=>el('button',{className:'abk',textContent:'‹ Volver',onclick:close});
// k: día AAAA-MM-DD o id de una grabación (abre su día); at: '<id>@<n>', una frase
async function open(k,at){const m0=(M||[]).find(x=>x.id===k);if(m0)k=ymd(m0.started_at);const R=deDia(k);if(!R.length){toast('Ya no está');return}if(li.hidden===false)ly=opt.scroll().scrollTop;
 stop();const c0=cur={k,R,started_at:R[0].started_at,ended_at:R.reduce((a,m)=>m.ended_at&&(!a||m.ended_at>a)?m.ended_at:a,null)};li.hidden=true;de.hidden=false;de.replaceChildren(bkB(),el('p',{className:'em',textContent:'Cargando…'}));opt.scroll().scrollTop=0;
 try{const a=[],b=[];for(let i=0;i<R.length;i+=60){const ids='&meeting_id=in.('+R.slice(i,i+60).map(m=>m.id).join(',')+')';const[x,y]=await Promise.all([rows('grab_lines?select=meeting_id,n,t,speaker,txt,dur,w'+ids+'&order=t,meeting_id,n'),rows('grab_chunks?select=meeting_id,seq,path,idx,deleted_at'+ids+'&order=meeting_id,seq')]);a.push(...x);b.push(...y)}
  if(cur!==c0)return;L=a.sort((x,y)=>new Date(x.t)-new Date(y.t));C=b.filter(c=>!c.deleted_at&&c.idx&&c.idx.length).sort((x,y)=>t0(x)-t0(y));segs()}catch(e){if(cur===c0)de.replaceChildren(bkB(),el('p',{className:'em',textContent:'No se ha podido cargar'}));return}
 draw();if(at){const i=L.findIndex(l=>l.meeting_id+'@'+l.n===at),r=lit(i);if(r)r.scrollIntoView({block:'center'})}}
function draw(){const k=cur.k,R=cur.R,s=D[k]&&D[k].summary,hay=new Set(C.map(c=>c.meeting_id)),ac=el('div',{className:'aac'});
 if(C.length&&G.length)ac.append(el('button',{className:'apr',textContent:'Escuchar todo',onclick:()=>play(G[0].a)}));
 if(L.length)ac.append(el('button',{textContent:'Copiar texto',onclick:async()=>{try{await navigator.clipboard.writeText(day(k+'T12:00Z')+'\n\n'+(s?s+'\n\n':'')+L.map(l=>'['+hms(l.t)+'] '+(who(l)?who(l)+': ':'')+l.txt).join('\n'));toast('Copiado')}catch(e){toast('No se ha podido copiar')}}}));
 const hd=el('div',{className:'abx adt'},el('h3',{className:'ati',textContent:D[k]&&D[k].title||day1(k)[0].toUpperCase()+day1(k).slice(1)}),D[k]&&D[k].title?el('p',{className:'me',textContent:day1(k)}):null,falta(R)?el('p',{className:'me',textContent:s?'Falta por añadir lo último. '+pend(k)+'.':pend(k)+'.'}):null,ac.firstChild?ac:null);
 const tr=el('div',{className:'abx atr'+(C.length?' pl':'')});let p=null,t9=0,mt=null;
 L.forEach((l,i)=>{const t=+new Date(l.t);if(t9&&(t-t9>6e5||mt!==l.meeting_id)){if(t-t9>6e4)tr.append(el('div',{className:'ga',textContent:'Pausa de '+Math.round((t-t9)/6e4)+' min'}));p=null}t9=t;mt=l.meeting_id;
  if(l.speaker&&l.speaker!==p){p=l.speaker;tr.append(el('button',{className:'sp',textContent:who(l),ariaLabel:who(l)+', cambiar nombre',onclick:()=>ren(l)}))}
  const r=el('div',{className:'ln'},el('time',{textContent:hms(l.t)}),el('span',{textContent:l.txt}));r.dataset.i=i;if(hay.has(l.meeting_id))r.onclick=e=>{if(!String(getSelection()))play(tocada(e,r,l))};tr.append(r)});
 const n=R.length,fo=el('details',{className:'abx fo'},el('summary',{},el('i'),'Audios',el('span',{textContent:n})),...R.map(m=>el('div',{className:'ait'},el('div',{className:'fr'},el('span',{textContent:rango(m)}),hay.has(m.id)?el('button',{textContent:'Oír',ariaLabel:'Oír la de las '+hm(m.started_at),onclick:()=>{const c=C.find(c=>c.meeting_id===m.id);SI||L.some(l=>l.meeting_id===m.id)?play(t0(c)):(sil(true),play(t0(c)))}}):el('small',{textContent:m.status==='subiendo'?'':'audio borrado'}),el('button',{className:'ade',textContent:'Borrar',ariaLabel:'Borrar la de las '+hm(m.started_at),onclick:()=>del(m)})),m.dudosa?ask(m):null)));
 fo.querySelector('i').outerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.500h6l2 2.500h10v10H3z"/></svg>';fo.open=!!cur.fo;fo.ontoggle=()=>{if(cur)cur.fo=fo.open};
 de.replaceChildren(bkB(),hd,...(s?[el('div',{className:'abx su',textContent:s})]:[]),fo,...(L.length?[tr]:[]))}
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
const t0=c=>c.idx[0][1],offs=(c,t)=>{let p=c.idx[0];for(const x of c.idx)if(x[1]<=t)p=x;return p[0]/16000+(t-p[1])/1000},wall=(c,o)=>{let p=c.idx[0];for(const x of c.idx)if(x[0]/16000<=o)p=x;return p[1]+(o-p[0]/16000)*1000};
// tramos con voz: cada frase con un poco de margen; los que están a menos de 1,5 s se juntan
let G=[],SI=localStorage.getItem('aud.si')==='1';const mmss=x=>{const s=Math.round(x/1000),h=Math.floor(s/3600);return(h?h+':'+String(Math.floor(s%3600/60)).padStart(2,'0'):Math.floor(s/60))+':'+String(s%60).padStart(2,'0')};
function segs(){G=[];G.len=0;for(const l of L){const t=+new Date(l.t),a=t-400,b=t+(l.dur||Math.max(1500,l.txt.length*75))+600,p=G[G.length-1];if(p&&a-p.b<1500)p.b=Math.max(p.b,b);else G.push({a,b})}G.forEach(g=>{g.p=G.len;G.len+=g.b-g.a})}
const cut=()=>!SI&&G.length>0;
// posición dentro de lo que se escucha <-> hora real
const all0=()=>t0(C[0]),pos=t=>{if(!cut())return t-all0();let p=0;for(const g of G){if(t<g.a)break;p=g.p+Math.min(t,g.b)-g.a}return p},at=p=>{if(!cut())return all0()+p;let g=G[0];for(const x of G)if(x.p<=p)g=x;return Math.min(g.a+p-g.p,g.b)},tot=()=>cut()?G.len:Math.max(1,+new Date(cur.ended_at||L.length&&L[L.length-1].t||all0()+6e5)-all0());
async function play(t){last=t;let g=null;if(cut()){g=G.find(x=>x.b>t+30);if(!g)return stop();t=Math.max(t,g.a)}
 const id=++pid;AC=AC||new AudioContext({sampleRate:16000});AC.resume();if(src){src.onended=null;src.stop();src=null}P=null;
 let i=0;C.forEach((c,k)=>{if(t0(c)<=t)i=k});pl.hidden=false;pp.textContent='Cargando';
 try{const c=C[i],b=await buf(c);if(id!==pid)return;Object.keys(bufs).forEach(k=>{if(k!==c.path&&k!==(C[i+1]||{}).path)delete bufs[k]});const o=Math.max(0,offs(c,t));if(o>=b.duration-.05){if(C[i+1])return play(t0(C[i+1]));return stop()}
  src=AC.createBufferSource();src.buffer=b;const v=AC.createGain(),s=AC.currentTime+.02,left=b.duration-o,d=g?Math.min(left,(g.b-t)/1000):left;src.connect(v);v.connect(AC.destination);
  if(g){v.gain.setValueAtTime(0,s);v.gain.linearRampToValueAtTime(1,s+.015);v.gain.setValueAtTime(1,s+Math.max(.02,d-.03));v.gain.linearRampToValueAtTime(0,s+Math.max(.03,d))}
  P={c,o,s,d};src.onended=()=>{if(id!==pid)return;if(g&&d<left)play(g.b);else C[i+1]?play(Math.max(t0(C[i+1]),t+1)):stop()};src.start(s,o,d);pp.textContent='Pausa';if(C[i+1])buf(C[i+1]).catch(()=>{})}
 catch(e){if(id===pid){pp.textContent='Reintentar';pt.textContent='No se ha podido cargar el audio'}}}
let last=0;const now=()=>P?wall(P.c,P.o+Math.max(0,Math.min(P.d,AC.currentTime-P.s))):0;
function stop(){pid++;if(src){src.onended=null;try{src.stop()}catch(e){}src=null}P=null;bufs={};pl.hidden=true;lit(-1);mw()}
pp.onclick=()=>{if(!P){if(pp.textContent==='Reintentar')play(last);return}if(AC.state==='running'){AC.suspend();pp.textContent='Seguir'}else{AC.resume();pp.textContent='Pausa'}};
const jump=d=>{if(!P)return;const p=pos(now())+d;if(p>=tot())return stop();play(at(Math.max(0,p)))};b1.onclick=()=>jump(-15e3);f1.onclick=()=>jump(15e3);
let drag=false;sk.oninput=()=>{drag=true;pt.textContent=mmss(+sk.value)+' / '+mmss(tot())};sk.onchange=()=>{drag=false;play(at(+sk.value))};
const psi=()=>si.setAttribute('aria-pressed',SI);psi();const sil=v=>{SI=v;localStorage.setItem('aud.si',SI?'1':'0');psi()};si.onclick=()=>{const t=now();sil(!SI);if(P)play(t)};
let on=-1;function lit(i){const a=de.querySelector('.ln.on');if(a)a.classList.remove('on');on=i;const r=de.querySelector('[data-i="'+i+'"]');if(r)r.classList.add('on');return r}
const HL=window.Highlight&&window.CSS&&CSS.highlights,mw=(l,r,t)=>{if(!HL)return;CSS.highlights.delete('aud-w');if(!l||!r)return;const W=pal(l);let i=0;while(i+1<W.length&&tw(l,i+1)<=t+130)i++;if(!W[i])return;const g=new Range(),x=r.lastChild.firstChild;g.setStart(x,W[i][0]);g.setEnd(x,W[i][1]);CSS.highlights.set('aud-w',new Highlight(g))};
setInterval(()=>{if(!P||AC.state!=='running')return;si.hidden=!G.length;const t=now();if(!drag){sk.max=tot();sk.value=pos(t);pt.textContent=hms(t)+' · '+mmss(pos(t))+' / '+mmss(tot())}let i=-1;for(let k=0;k<L.length&&+new Date(L[k].t)<=t+150;k++)i=k;if(i>=0&&i!==on){const r=lit(i),b=r.getBoundingClientRect();if(b.top<70||b.bottom>innerHeight-150)r.scrollIntoView({block:'center'})}if(i>=0)mw(L[i],de.querySelector('.ln.on'),t)},120);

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
