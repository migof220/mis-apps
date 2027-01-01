/* Libro de recetas: dentro de Notas (tareas.html y tareas-pc.html) y, solo para leer, en la Casa de Katty. Aquí no se añade ni se cambia ninguna.
   Datos en public.docs, app 'recetas', col 'r', una fila por receta: {tit, rac: raciones, prox: «La próxima vez», ing:[{q: número o null, u: unidad, n: nombre}], pasos:[texto], nota, url}. prox, nota y url pueden faltar.
   Se pide siempre la lista entera: así una borrada desaparece también donde no llegan las borradas. Las raciones y lo tachado se quedan en el aparato ese día (rec.hoy).
   opt.cambia: se llama cuando cambia la lista. Los textos se pintan siempre como texto, nunca como HTML */
window.RECETAS=opt=>{'use strict';
const P=window.parent,SB='https://ywrysnfdytaavzflxjxj.supabase.co',SBK='sb_publishable_797lmPOIEOpyI-hY2V8GRw_xRFlbqGE',OWN='3854aeb9-0e9d-4ede-9c70-0d11a65ff967',MAX=24;
const LS={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const flat=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),num=x=>x==null||x===''||!isFinite(x)?null:+x;
const hoy=()=>new Date().toLocaleDateString('sv-SE'),rac=r=>Math.max(1,Math.round(+r.rac)||1);
const raciones=n=>n+(n===1?' ración':' raciones');

/* ---- datos ---- */
let R=LS.get('rec.docs',[]),PL=false;
async function pull(){if(PL||navigator.onLine===false||P===window||!P.sbTok)return;PL=true;const c=new AbortController(),h=setTimeout(()=>c.abort(),30000);
 try{const t=await P.sbTok();if(!t)return;const r=await fetch(SB+'/rest/v1/docs?app=eq.recetas&col=eq.r&user_id=eq.'+OWN+'&deleted=is.false&select=id,data&order=id.asc',{signal:c.signal,headers:{apikey:SBK,Authorization:'Bearer '+t}});if(!r.ok)return;
  const N=(await r.json()).map(x=>({id:x.id,d:x.data||{}}));if(JSON.stringify(N)===JSON.stringify(R))return;R=N;LS.set('rec.docs',R);if(ab){if(R.some(x=>x.id===ab))pinta();else dl.close()}opt.cambia()}
 catch(e){}finally{clearTimeout(h);PL=false}}
/* por orden alfabético; q = lo que se busca, en el nombre y en los ingredientes */
const lista=q=>{q=flat(q).trim();return R.filter(x=>!q||flat([x.d.tit,...(x.d.ing||[]).map(i=>i.n)].join('\n')).includes(q)).map(x=>({id:x.id,tit:x.d.tit||'Receta',rac:raciones(rac(x.d))})).sort((a,b)=>a.tit.localeCompare(b.tit,'es'))};

/* ---- lo de hoy en este aparato: {d: día, r:{id:{n: raciones, t:[ingredientes tachados]}}} ---- */
const est=()=>{const e=LS.get('rec.hoy',{});return e.d===hoy()?e:{d:hoy(),r:{}}};
const pon=f=>{const e=est(),r=e.r[ab]=e.r[ab]||{};f(r);LS.set('rec.hoy',e);pinta()};

/* ---- cantidades ---- */
const coma=x=>String(x).replace('.',','),medio=x=>x%1===.5?(x>1?Math.floor(x):'')+'½':coma(x);
function cant(i,n,r){const q=num(i.q),u=String(i.u||'').trim();if(q===null)return'';let x=+(q*n/r).toFixed(6),t;
 if(n!==r&&q)x=u==='g'||u==='ml'?Math.max(1,x<100?Math.round(x):Math.round(x/5)*5):u?Math.max(.1,Math.round(x*10)/10):Math.max(.5,Math.round(x*2)/2);
 /* «1 cucharada», «2 cucharadas» */return(u?coma(x):medio(x))+(u?' '+(x>1&&/^.{3,}[aeo]$/.test(u)?u+'s':u):'')}

/* ---- la receta abierta ---- */
let ab=null;const dl=el('dialog','rcd');dl.setAttribute('aria-labelledby','rcT');document.body.append(dl);
const ic=(d,t,f)=>{const b=el('button');b.type='button';b.setAttribute('aria-label',t);b.innerHTML=`<svg class="fl" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;b.onclick=f;return b};
function pinta(){const x=R.find(x=>x.id===ab);if(!x)return;const r=x.d,r0=rac(r),e=est().r[ab]||{},n=e.n||r0,T=e.t||[],y=dl.lastChild?dl.lastChild.scrollTop:0,fo=dl.contains(document.activeElement)&&document.activeElement.dataset.f;
 const h=el('div','rch'),t=el('h3','',r.tit||'Receta'),b=el('div','rcb');t.id='rcT';b.tabIndex=-1;h.append(t,ic('M6 6l12 12M18 6L6 18','Cerrar',()=>dl.close()));
 const va=d=>()=>pon(o=>{const m=Math.max(1,Math.min(Math.max(MAX,r0),n+d));if(m===r0)delete o.n;else o.n=m}),me=ic('M5 12h14','Una ración menos',va(-1)),ma=ic('M12 5v14M5 12h14','Una ración más',va(1)),ra=el('div','rcr'),v=el('b','',n);me.dataset.f='-';ma.dataset.f='+';me.disabled=n<=1;ma.disabled=n>=Math.max(MAX,r0);v.setAttribute('role','status');ra.append(el('h4','','Raciones'),me,v,ma);b.append(ra);
 if(n!==r0)b.append(el('p','rcg','El molde y el tiempo del horno son para '+r0));
 if(r.prox){const p=el('div','rcp');p.append(el('h4','','La próxima vez'),el('p','',r.prox));b.append(p)}
 if((r.ing||[]).length){const u=el('ul','rci');r.ing.forEach((i,k)=>{const l=el('li'),z=el('button'),id=k+'|'+i.n,on=T.includes(id);z.type='button';z.dataset.f='i'+k;z.setAttribute('role','checkbox');z.setAttribute('aria-checked',on);z.append(el('b','',cant(i,n,r0)),el('span','',i.n));z.onclick=()=>pon(o=>{o.t=on?T.filter(a=>a!==id):[...T,id]});l.append(z);u.append(l)});b.append(el('h4','','Ingredientes'),u)}
 if((r.pasos||[]).length){const o=el('ol','rco');r.pasos.forEach((p,k)=>{const l=el('li');l.append(el('i','',k+1),el('span','',p));o.append(l)});b.append(el('h4','','Cómo se hace'),o)}
 if(r.nota)b.append(el('p','rcg',r.nota));
 if(/^https:\/\/[^\s/]/i.test(r.url||'')){const a=el('a','rcl','Ver la original');a.href=r.url;a.target='_blank';a.rel='noopener noreferrer';b.append(a)}
 dl.replaceChildren(h,b);b.scrollTop=y;if(fo){const f=[...dl.querySelectorAll('[data-f]')].find(z=>z.dataset.f===fo);if(f)f.focus({preventScroll:true})}}
function abre(id){if(!R.some(x=>x.id===id))return;ab=id;pinta();dl.showModal();dl.lastChild.scrollTop=0;dl.lastChild.focus();luz()}
dl.addEventListener('close',()=>{ab=null;dl.replaceChildren();luz()});dl.addEventListener('click',e=>{if(e.target===dl)dl.close()});

/* con una abierta y a la vista, la pantalla no se apaga. Si el aparato no deja, no pasa nada */
let wl=null,pido=false,vis=false;
async function luz(){const q=()=>!!ab&&vis&&!document.hidden;if(!q()){const w=wl;wl=null;if(w)w.release().catch(()=>{});return}if(wl||pido||!navigator.wakeLock)return;pido=true;let w=null;try{w=await navigator.wakeLock.request('screen')}catch(e){}pido=false;if(!w)return;if(!q()){w.release().catch(()=>{});return}wl=w;w.addEventListener('release',()=>{if(wl===w)wl=null})}
new IntersectionObserver(L=>{vis=L[L.length-1].isIntersecting;luz()}).observe(dl);

document.addEventListener('visibilitychange',()=>{luz();if(!document.hidden){if(ab)pinta();pull()}});addEventListener('online',pull);setInterval(()=>{if(!document.hidden)pull()},60000);pull();
return{pull,lista,abre}};
