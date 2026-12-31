/* Una tarea en espera lleva su texto entre ¿…?. Un toque en la casilla = hecha; solo las listas de documentos (data.dos=1) van en dos toques, una casilla por línea de data.exp:
   «• Cosa · nota», «• ¿Cosa? · nota», «✓ Cosa · nota» */
window.DOS=(()=>{
 /* v267: un enlace, [texto](dirección) o una dirección suelta: sus «¿», «?» y « · » no son del texto */const EN=/\[[^\]]*\]\(\S*\)|(?:https?:\/\/|www\.)\S+/g;
 /* pedida: ¿…?. Si acaba en una dirección y la pregunta ya se había cerrado antes, el último «?» es de la dirección */const Q={test:t=>{const s=t.replace(EN,'_').trim();return/^\s*¿.*\?\s*$/.test(t)&&(s.endsWith('?')||!s.includes('?'))}},l1=t=>String(t||'').split('\n');
 /* puede estar en espera: todo menos dudas y notas */const es=(id,d)=>!!d&&!d.ask&&!d.note;
 /* lista de documentos: se ve en Notas y sus casillas van en dos toques */const doble=d=>!!d&&d.dos===1;
 const ped=(id,d)=>es(id,d)&&Q.test(l1(d.txt)[0]);
 /* v264: en espera y recogida en la fila «En espera»: no con estrella, ni las listas de documentos (dos = 1), ni si data.insiste (AAAA-MM-DD, la pone la tarea «Tareas») ya ha llegado */const espera=(id,d,t)=>ped(id,d)&&!d.pri&&!d.done&&!d.arch&&!doble(d)&&!(d.insiste&&String(d.insiste).slice(0,10)<=t);
 const quita=t=>{const L=l1(t);if(Q.test(L[0]))L[0]=L[0].trim().slice(1,-1).trim();return L.join('\n')};
 const pon=t=>{const L=l1(t);L[0]='¿'+L[0].replace(new RegExp(EN.source+'|[¿?]','g'),x=>x.length>1?x:'').trim()+'?';return L.join('\n')};
 const R=/^(\s*)([•✓])\s+(\S.*)$/;
 const parte=l=>{const m=R.exec(l);if(!m)return null;const i=m[3].replace(EN,x=>'_'.repeat(x.length)).indexOf(' · '),nom=i<0?m[3]:m[3].slice(0,i),nota=i<0?'':m[3].slice(i+3);return{s:m[1],nom:nom.trim(),nota,e:m[2]==='✓'?2:Q.test(nom)?1:0}};
 const cuando=()=>{const d=new Date();return'pedido el '+d.getDate()+'/'+(d.getMonth()+1)};
 const sin=n=>n.replace(/(^|, )pedido el \d+\/\d+/i,'').trim();
 /* uno = de un solo toque: también la que estaba entre ¿…? pasa a hecha */const tog=(l,uno)=>{const p=parte(l);if(!p)return l;const n=quita(p.nom),j=(a,b)=>p.s+a+(b?' · '+b:'');
  return p.e===0&&!uno?j('• '+pon(n),[sin(p.nota),cuando()].filter(Boolean).join(', ')):p.e<2?j('✓ '+n,p.nota):j('• '+n,sin(p.nota))};
 /* orden en pantalla (el texto guardado no se mueve): dentro de cada grupo «## », lo que falta por pedir, lo pedido y lo recibido; y arriba los grupos con algo por pedir.
    v268: lo escrito detrás de una casilla es suyo y va con ella (un bloque ``` va entero); lo de antes de la primera, arriba. Las «- [ ]» no se ordenan por hechas. F = los números de línea en el orden en que se quedan mientras se tocan casillas */
 const orden=(x,F)=>{const T=String(x).split('\n');if(F)return F.map(n=>[n,T[n]]);const G=[{h:[],c:[]}];let cp=0;T.forEach((l,n)=>{const z=l.trim()==='```';if(!cp&&l.startsWith('## '))G.push({h:[],c:[]});const g=G[G.length-1],m=!cp&&!z&&/^\s*(?:[•✓]|(-)\s\[[ xX]\])\s+\S/.exec(l);
   if(m)g.c.push({L:[[n,l]],e:m[1]?0:parte(l).e,b:m[1]});else if(cp||l.trim())(g.c.length?g.c[g.c.length-1].L:g.h).push([n,l]);if(z)cp=!cp});
  const f=g=>Math.min(3,...g.c.filter(c=>!c.b).map(c=>c.e));
  return[G[0],...G.slice(1).map((g,i)=>[g,i]).sort((a,b)=>f(a[0])-f(b[0])||a[1]-b[1]).map(a=>a[0])].flatMap(g=>[...g.h,...g.c.map((c,i)=>[c,i]).sort((a,b)=>a[0].e-b[0].e||a[1]-b[1]).flatMap(a=>a[0].L)])};
 /* ¿se ordenan sus casillas? data.dos=0 lo quita */
 const lista=d=>!!d&&d.dos!==0;
 /* con alguna casilla de la descripción hecha y alguna sin hacer, en la lista se ve solo lo que falta: devuelve cómo se enseña {txt, exp}; lo guardado no cambia. Pedida (¿…?) cuenta como que falta */
 const falta=d=>{if(!d||d.note||d.done)return d;let cp=0,n=0;const F=[];for(const l of l1(d.exp)){if(l.trim()==='```'){cp=!cp;continue}const m=!cp&&/^\s*(?:([•✓])|-\s\[( |x|X)\])\s+(\S.*)$/.exec(l);if(!m)continue;n++;if(m[1]!=='✓'&&!/x/i.test(m[2]||''))F.push(parte('• '+m[3]).nom)}
  const T=l1(d.txt),q=Q.test(T[0]);if(!F.length||F.length===n||!T[0].trim()||R.test(T[0]))return d;
  const t=(q?quita(T[0]):T[0]).trim(),c=t.search(/:(\s|$)/),t1=c>0?t.slice(0,c).trim():t;T[0]=(q?'¿'+t1+'?':t1)+` (falta ${F.length} de ${n})`;return Object.assign({},d,{txt:T.join('\n'),exp:F.join(' · ')})};
 /* quita todas las marcas (✓ y [x]) sin tocar nada más; en la descripción (f 'exp'), los bloques ``` se dejan. hay: si se puede (ni listas de documentos ni lo de Claude) y hay alguna marcada */
 const desm=(x,f)=>{let cp=0;return l1(x).map(l=>{if(f==='exp'&&l.trim()==='```'){cp=!cp;return l}return cp?l:l.replace(/^(\s*)✓(?=\s)/,'$1•').replace(/^(\s*-\s\[)[xX](?=\]\s)/,'$1 ')}).join('\n')};
 const hay=d=>!!d&&!doble(d)&&!d.cl&&!d.ask&&['txt','exp'].some(f=>d[f]&&desm(d[f],f)!==String(d[f]));
 /* lo que va debajo del título en las filas que se abren. m = 'a', más adelante: su día y el detalle; 'e', en espera: data.falta o, si no hay, el detalle, y desde cuándo (data.desde, AAAA-MM-DD) */
 const dia=s=>{const x=new Date(s+'T12:00').toLocaleDateString('es-ES',{weekday:'long',day:'numeric'}).replace(',','');return x[0].toUpperCase()+x.slice(1)},okd=s=>/^\d{4}-\d\d-\d\d$/.test(s||'');
 const bajo=(d,m)=>{const x=DET(d.exp);if(m==='a')return[!d.arch&&okd(d.date)?dia(d.date):'',x].filter(Boolean).join(' · ');if(m!=='e')return x;
  const f=l1(d.falta).find(l=>l.trim())||x,z=okd(d.desde)?'desde el '+ +d.desde.slice(8)+'/'+ +d.desde.slice(5,7):'';return[f.trim(),z].filter(Boolean).join(' · ').replace(/^desde/,'Desde')};
 /* el título de cada mes en «Más adelante»; sin día, «Sin fecha» */const mes=(d,t)=>{if(d.arch||!okd(d.date))return'Sin fecha';const x=new Date(d.date+'T12:00').toLocaleDateString('es-ES',{month:'long'});return x[0].toUpperCase()+x.slice(1)+(d.date.slice(0,4)===t.slice(0,4)?'':' '+d.date.slice(0,4))};
 /* lo que se le quita al decir «Ya no espera», además de los ¿…? */const LIBRE=['pd','insiste','falta','desde','arch'];
 return{doble,bajo,mes,LIBRE,es,ped,desm,hay,espera,pon,quita,parte,tog,orden,lista,falta}})();
/* v254: la primera línea que dice algo del detalle de una tarea o cita, sin signos ni enlaces; las de fecha de aviso se saltan, salvo que no haya otra */
window.DET=x=>{const L=String(x||'').split('\n').map(l=>l.replace(/^\s*(?:#+\s+|[•✓-]\s*(?:\[[ xX]?\]\s*)?)/,'').replace(/\[([^\]]+)\]\(https?:[^)\s]*\)/g,'$1').trim()).filter(l=>l&&!/^[`\-–—=_*•✓]+$/.test(l));
 return L.find(l=>!/^(avisad[oa]|puest[oa] al d[ií]a|actualizad[oa]) el\b/i.test(l))||L[0]||''};
/* v268: el título para un aviso: su primera línea, sin ¿…?, casilla ni direcciones */
window.TITU=x=>{const t=DOS.quita(String(x||'').split('\n').find(l=>l.trim())||'').replace(/^\s*[•✓-]\s+/,'').trim();return t.replace(/\[([^\]]+)\]\(https?:\S*\)/g,'$1').replace(/https?:\/\/\S+/g,'').trim()||t};
/* v268: al marcar, nada se mueve hasta ESPERA ms después del último toque; entonces las tocadas (T) se apagan y, al volver a pintar (f), las demás filas (R) se deslizan a su sitio */
window.ESPERA=3000;window.MUEVE=async(T,R,f)=>{const no=matchMedia('(prefers-reduced-motion:reduce)').matches,k=l=>l.dataset.k||l.dataset.id||l.textContent;if(no)return f();
 T.forEach(l=>l.animate([{opacity:1},{opacity:0}],{duration:200,fill:'forwards'}));if(T.length)await new Promise(r=>setTimeout(r,200));
 const Y=new Map(R().map(l=>[k(l),l.getBoundingClientRect().top]));if(f()===false)return;
 R().forEach(l=>{const y=Y.get(k(l)),r=l.getBoundingClientRect(),d=y==null?0:(y-r.top)*(l.offsetHeight/r.height||1);if(y==null)l.animate([{opacity:0},{opacity:1}],200);else if(Math.abs(d)>1)l.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:250,easing:'ease'})})};
/* v263: citas de varios días: hasta cuándo, siendo z el último día y t hoy */
window.HASTA=(z,t)=>{const d=new Date(z+'T12:00'),n=Math.round((d-new Date(t+'T12:00'))/864e5);return n===0?'Hasta hoy':'Hasta el '+d.toLocaleDateString('es-ES',n>0&&n<=7?{weekday:'long'}:{day:'numeric',month:'long'})};
/* cita juntada en una tarea: sus marcas llevan ser y done; no se ve en ningún sitio. La de varios días, en la fila del primer día o en la de cada uno */
window.JUNTA=(...M)=>M.some(m=>m&&m.ser&&m.done);
/* v263: rutinas de día entero (id = uid|fecha): de cada una solo queda pendiente la última que ya ha llegado, esté hecha o no; una movida a mano, mientras no llegue otra. L = [{id, od: su día}]; devuelve si una {id, od, f: día en que sale, mv: movida} sigue pendiente */
window.RUTINA=(L,t)=>{const u={},k=id=>{const i=id.indexOf('|');return i>0?id.slice(0,i):''};L.forEach(x=>{const r=k(x.id);if(r&&x.od<=t&&!(u[r]>x.od))u[r]=x.od});return x=>{const q=u[k(x.id)];return!q||x.od===q||!!x.mv&&x.f>=q}};
