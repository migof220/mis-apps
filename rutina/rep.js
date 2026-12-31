/* Hora con aviso y tareas que se repiten (tareas.html y tareas-pc.html). Se escriben en el título: «a las 17:00 llamar», «cada lunes».
   data.hora 'HH:MM'. data.rep {u:'d' días|'s' semanas|'m' meses|'a' años, n: cada cuántos, y según u: d:[1..7] días de la semana (1 = lunes), dm: día del mes (31 = el último si no hay), md:'MM-DD'}; también vale escrita: 'cada lunes'.
   data.rd = el día que le toca en su serie (date es el día en que está: puede haberse movido). data.sig = id de la siguiente, en la que ya se ha hecho. data.sus = 1, quitada por la app (sustituida o deshecha), no por él.
   Cada una de la serie es una fila: <id de la primera>~<rd>. Solo hay una abierta */
window.REP=(()=>{'use strict';
 const DS=['lunes','martes','miércoles','jueves','viernes','sábado','domingo'],MS=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
 const NU={una:1,uno:1,primero:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,quince:15,veinte:20,treinta:30},num=x=>/^\d+$/.test(x)?+x:NU[x.toLowerCase()];
 const p2=n=>String(n).padStart(2,'0'),plano=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),okd=s=>/^\d{4}-\d\d-\d\d$/.test(s||'')&&!isNaN(Date.parse(s));
 /* fechas sin horas, para que el cambio de hora no las mueva */
 const U=s=>Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10)),F=t=>new Date(t).toISOString().slice(0,10),mas=(s,n)=>F(U(s)+n*864e5),ds=s=>(new Date(U(s)).getUTCDay()+6)%7+1,lun=s=>mas(s,1-ds(s));
 const mes=(y,m,d)=>{y+=Math.floor(m/12);m=(m%12+12)%12;return y+'-'+p2(m+1)+'-'+p2(Math.min(d,new Date(Date.UTC(y,m+1,0)).getUTCDate()))};
 const vale=r=>!!r&&typeof r==='object'&&'dsma'.includes(r.u)&&r.u.length===1&&Number.isInteger(r.n)&&r.n>0&&r.n<1000&&(r.u==='s'?Array.isArray(r.d)&&r.d.length>0&&r.d.every(x=>x>=1&&x<=7):r.u==='m'?r.dm>=1&&r.dm<=31:r.u==='a'?/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(r.md||''):true);
 /* la que toca después de s */
 function sig(r,s){if(r.u==='d')return mas(s,r.n);
  if(r.u==='s'){for(let i=1;;i++){const x=mas(s,i);if(r.d.includes(ds(x))&&(U(lun(x))-U(lun(s)))/6048e5%r.n===0)return x}}
  const y=+s.slice(0,4),m=+s.slice(5,7)-1;for(let k=0;;k++){const x=r.u==='m'?mes(y,m+k*r.n,r.dm):mes(y+k*r.n,+r.md.slice(0,2)-1,+r.md.slice(3));if(x>s)return x}}
 /* la primera desde s, s incluido */
 const pri=(r,s)=>r.u==='d'?s:sig(Object.assign({},r,{n:1}),mas(s,-1));
 /* la última que ya ha llegado el día t, empezando en s */
 const ult=(r,s,t)=>{for(let n;(n=sig(r,s))<=t;)s=n;return s};
 const comp=(r,s)=>r.u==='s'?{u:'s',n:r.n,d:r.d||[ds(s)]}:r.u==='m'?{u:'m',n:r.n,dm:r.dm||+s.slice(8)}:r.u==='a'?{u:'a',n:r.n,md:r.md||s.slice(5)}:{u:'d',n:r.n};
 const y=L=>L.length<2?L[0]:L.slice(0,-1).join(', ')+' y '+L[L.length-1];
 const texto=r=>{const c=(a,b)=>r.n===1?a:'cada '+r.n+' '+b;
  if(r.u==='d')return c('cada día','días');if(r.u==='s'){const L=r.d.map(x=>DS[x-1]);return r.n>1?`cada ${r.n} semanas, el ${y(L)}`:r.d.join()==='1,2,3,4,5'?'cada día de lunes a viernes':'cada '+y(L)}
  if(r.u==='m')return r.n>1?`cada ${r.n} meses, el día ${r.dm}`:`el ${r.dm} de cada mes`;return c('cada año','años')+`, el ${+r.md.slice(3)} de ${MS[+r.md.slice(0,2)-1]}`};
 /* ---- leer la frase ---- */
 const I='(?<![\\p{L}\\d])',Z='(?![\\p{L}\\d])',NN='(\\d{1,3}|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte|treinta)',D='(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bados?|domingos?)',LD='('+D+'(?:\\s*(?:,|y|e)\\s*'+D+')*)',M='('+MS.join('|')+'|setiembre)';
 const re=x=>new RegExp(I+x+Z,'iu'),dias=x=>[...new Set(plano(x).match(/lunes|martes|miercoles|jueves|viernes|sabado|domingo/g).map(z=>DS.findIndex(q=>plano(q)===z)+1))].sort(),md=(d,m)=>{m=plano(m)==='setiembre'?8:MS.indexOf(plano(m));return+d>=1&&+d<=[31,29,31,30,31,30,31,31,30,31,30,31][m]?p2(m+1)+'-'+p2(+d):null},dm=d=>{d=/ltimo/i.test(d)?31:num(d);return d>=1&&d<=31?d:null};
 const DM='(\\d{1,2}|uno|primero|[uú]ltimo\\s+d[ií]a)';
 const RR=[
  [re('(?:cada\\s+d[ií]a|todos\\s+los\\s+d[ií]as),?\\s+de\\s+lunes\\s+a\\s+viernes'),()=>({u:'s',n:1,d:[1,2,3,4,5]})],
  [re('cada\\s+'+NN+'\\s+semanas(?:,?\\s+(?:el|los)\\s+'+LD+')?'),m=>({u:'s',n:num(m[1]),d:m[2]&&dias(m[2])})],
  [re('(?:cada\\s+semana|todas\\s+las\\s+semanas)(?:,?\\s+(?:el|los)\\s+'+LD+')?'),m=>({u:'s',n:1,d:m[1]&&dias(m[1])})],
  [re('(?:cada|todos\\s+los)\\s+'+LD),m=>({u:'s',n:1,d:dias(m[1])})],
  [re('(?:el\\s+)?(\\d{1,2})\\s+de\\s+'+M+'(?:\\s+de)?,?\\s+cada\\s+a[ñn]o'),m=>({u:'a',n:1,md:md(m[1],m[2])})],
  [re('cada\\s+(\\d{1,2})\\s+de\\s+'+M),m=>({u:'a',n:1,md:md(m[1],m[2])})],
  [re('cada\\s+'+NN+'\\s+a[ñn]os(?:,?\\s+el\\s+(\\d{1,2})\\s+de\\s+'+M+')?'),m=>({u:'a',n:num(m[1]),md:m[2]&&md(m[2],m[3])})],
  [re('(?:cada\\s+a[ñn]o|todos\\s+los\\s+a[ñn]os)(?:,?\\s+el\\s+(\\d{1,2})\\s+de\\s+'+M+')?'),m=>({u:'a',n:1,md:m[1]&&md(m[1],m[2])})],
  [re('(?:el\\s+)?(?:d[ií]a\\s+)?'+DM+'\\s+de\\s+(?:cada\\s+mes|todos\\s+los\\s+meses)'),m=>({u:'m',n:1,dm:dm(m[1])})],
  [re('cada\\s+'+NN+'\\s+meses(?:,?\\s+el\\s+(?:d[ií]a\\s+)?'+DM+')?'),m=>({u:'m',n:num(m[1]),dm:m[2]&&dm(m[2])})],
  [re('(?<!\\d\\s+de\\s+)(?:cada\\s+mes|todos\\s+los\\s+meses)(?:,?\\s+el\\s+(?:d[ií]a\\s+)?'+DM+')?'),m=>({u:'m',n:1,dm:m[1]&&dm(m[1])})],
  [re('cada\\s+d[ií]a\\s+(\\d{1,2})'),m=>({u:'m',n:1,dm:dm(m[1])})],
  [re('cada\\s+'+NN+'\\s+d[ií]as'),m=>({u:'d',n:num(m[1])})],
  [re('(?:cada\\s+d[ií]a|todos\\s+los\\s+d[ií]as)'),()=>({u:'d',n:1})]];
 const HR=new RegExp(I+'a\\s+las?\\s+(\\d{1,2}|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)(?:[:.h](\\d{2}))?(?:\\s*h(?:oras)?)?(\\s+y\\s+media|\\s+y\\s+cuarto|\\s+menos\\s+cuarto)?(\\s+(?:de|por)\\s+la\\s+(?:mañana|tarde|noche|madrugada)|\\s+del\\s+mediod[ií]a)?'+Z+'(?!\\s*[-–]\\s*\\d|\\s+a\\s+(?:las?\\s+)?\\d|[:.]\\d|\\s+(?:d[ií]as?|semanas?|mes(?:es)?|años?|personas?|veces|minutos?|horas?|kil[oó]metros?|km)'+Z+')','iu');
 /* de la 1 a las 6, sin decir nada más, es por la tarde; «05:30» es de madrugada */
 function hora(m){let h=num(m[1]),n=m[2]?+m[2]:0;const q=m[3]||'',f=plano(m[4]||'');if(h>23||n>59||/^a\s+la\s/i.test(m[0])&&h!==1||h===12&&/noche|madrugada/.test(f))return null;if(/tarde|noche|mediodia/.test(f)){if(h<12)h+=12}else if(!f&&h>=1&&h<=6&&m[1][0]!=='0')h+=12;if(/media/.test(q))n=30;else if(/y\s+cuarto/.test(q))n=15;else if(/menos/.test(q)){h=(h+23)%24;n=45}return p2(h)+':'+p2(n)}
 function leer(t){const L=String(t||'').split('\n'),q=DOS.quita(L[0])!==L[0];let s=q?DOS.quita(L[0]):L[0],h=null,r=null,ini=false;
  const fuera=m=>{if(!s.slice(0,m.index).trim())ini=true;s=s.slice(0,m.index)+' '+s.slice(m.index+m[0].length)};
  for(const[x,f]of RR){const m=x.exec(s);if(!m)continue;const z=f(m);if('dm'in z&&z.dm===null||'md'in z&&z.md===null||!(z.n>0))continue;r=z;fuera(m);break}
  {const m=HR.exec(s),z=m&&hora(m);if(z){h=z;fuera(m)}else{const c=/^\s*([01]?\d|2[0-3]):([0-5]\d)(?:\s*h)?(?=[\s,])(?!\s*[-–]\s*\d|\s+a\s+(?:las\s+)?\d)/i.exec(s);if(c){h=p2(+c[1])+':'+c[2];fuera(c)}}}
  if(!h&&!r)return{txt:String(t||'')};
  s=s.replace(/\s+/g,' ').replace(/\s+([,.;:!])/g,'$1').replace(/([,;:])[,;:]+/g,'$1').replace(/^[\s,;:.\-–]+|[\s,;\-–]+$/g,'');if(!/[\p{L}\d]/u.test(s))return{txt:String(t||'')};
  if(ini&&/^\p{Ll}/u.test(s))s=s[0].toUpperCase()+s.slice(1);
  L[0]=q?DOS.pon(s):s;const o={txt:L.join('\n')};if(h)o.hora=h;if(r)o.rep=r;return o}
 /* ¿se le leen la hora y la repetición? No a las notas, a las que no tienen fecha ni a lo que deja Claude */
 const lee=d=>!!d&&!d.note&&!d.arch&&!d.cl&&!d.ask;
 const repDe=d=>{let r=d.rep;if(typeof r==='string'){r=leer('x '+r).rep;r=r&&comp(r,okd(d.rd)?d.rd:d.date)}return vale(r)?r:null};
 /* lo que se ve al editar: el título con su repetición y su hora detrás */
 const frase=d=>{const r=lee(d)&&repDe(d),h=lee(d)&&d.hora;if(!r&&!h)return String(d.txt==null?'':d.txt);const L=String(d.txt).split('\n'),q=DOS.quita(L[0])!==L[0],s=(q?DOS.quita(L[0]):L[0])+(r?' '+texto(r):'')+(h?' a las '+h:'');L[0]=q?DOS.pon(s):s;return L.join('\n')};
 /* tarea nueva: saca la hora y la repetición del texto y la pone en su primer día */
 function nueva(d,t){if(!lee(d))return d;const x=leer(d.txt),o=Object.assign({},d,{txt:x.txt});if(x.hora)o.hora=x.hora;if(x.rep){const b=okd(d.date)&&d.date>t?d.date:t;o.rep=comp(x.rep,b);o.date=o.rd=pri(o.rep,b)}return o}
 /* cambia el título de d por v (con la frase entera); dia = el día que se ha elegido a la vez, si se ha cambiado */
 function edita(d,v,t,dia){const o=Object.assign({},d);if(!lee(d)){o.txt=v;return o}const x=leer(v),r0=repDe(d);o.txt=x.txt;if(x.hora)o.hora=x.hora;else delete o.hora;
  if(!x.rep){for(const k of['rep','rd','sig'])if(r0)delete o[k];return o}
  const b=dia||(d.date>t?d.date:t),r=comp(x.rep,r0&&okd(d.rd)?d.rd:b);if(r0&&JSON.stringify(r)===JSON.stringify(r0))return o;o.rep=comp(x.rep,b);o.date=o.rd=pri(o.rep,b);return o}
 /* ---- la serie ---- */
 const base=id=>String(id).split('~')[0],rdOf=d=>okd(d.rd)?d.rd:d.date;
 /* sin casillas marcadas, ni «pedido el…» ni ¿…? */
 const vacia=(x,tit)=>{let cp=0;return String(x).split('\n').map((l,i)=>{if(l.trim()==='```'){cp=!cp;return l}if(cp)return l;const b=l.replace(/^(\s*-\s\[)[xX]\]/,'$1 ]');if(b!==l)return b;let p=DOS.parte(l);if(!p)return tit&&!i?DOS.quita(l):l;const n=p.nota.replace(/(^|, )pedido el \d+\/\d+/i,'').trim();return p.s+'• '+DOS.quita(p.nom)+(n?' · '+n:'')}).join('\n')};
 const QU=['done','pd','pq','sig','sus','del','insiste','rd'];
 const otra=(d,r,n)=>{const o=Object.assign({},d,{rep:r,date:n,rd:n});for(const k of QU)if(k!=='rd')delete o[k];o.txt=vacia(o.txt,1);if(o.exp)o.exp=vacia(o.exp);return o};
 /* lo que hay que cambiar para que cada serie tenga una abierta, y solo una. R = [{id,d}] sin las borradas; t = hoy; solo = una serie. Da {id, nueva:d} | {id, quita:1} | {id, s, r} (poner y quitar campos) */
 function cuadra(R,t,solo){const G=new Map(),O=[],ID=new Set(R.filter(x=>!x.d.del).map(x=>x.id));
  for(const x of R){const d=x.d,b=base(x.id);if(solo&&b!==solo||!d.rep||d.note||d.arch||d.del)continue;const r=repDe(d),rd=rdOf(d);if(!r||!okd(rd))continue;G.has(b)||G.set(b,[]);G.get(b).push({id:x.id,d,r,rd})}
  for(const[b,L]of G){L.sort((x,y)=>x.rd<y.rd?-1:x.rd>y.rd?1:x.id<y.id?-1:1);const A=L.filter(x=>!x.d.done),H=L.filter(x=>x.d.done);
   const crea=(x,n)=>{while(ID.has(b+'~'+n))n=sig(x.r,n);O.push({id:b+'~'+n,nueva:otra(x.d,x.r,n)});return b+'~'+n};
   if(A.length){const V=A.filter(x=>x.rd<=t),k=V.length?V[V.length-1]:A[0];A.forEach(x=>x!==k&&O.push({id:x.id,quita:1}));
    const n=ult(k.r,k.rd,t);if(n>k.rd&&(!okd(k.d.date)||k.d.date<t)){crea(k,n);O.push({id:k.id,quita:1})}
    else{const s={},r=[];if(k.d.rd!==k.rd)s.rd=k.rd;if(typeof k.d.rep==='string')s.rep=k.r;if(k.d.sig)r.push('sig');if(Object.keys(s).length||r.length)O.push({id:k.id,s,r})
     H.forEach(x=>!x.d.sig&&x.rd<k.rd&&O.push({id:x.id,s:{sig:k.id},r:[]}))}}
   else{const x=H[H.length-1];if(x.d.sig)continue;const f=okd(x.d.done)&&x.d.done>x.rd?x.d.done:x.rd;let n=sig(x.r,x.rd);while(n<=f)n=sig(x.r,n);n=n<t?ult(x.r,n,t):n;O.push({id:x.id,s:{sig:crea(x,n)},r:[]})}}
  return O}
 /* ---- en pantalla y en el móvil ---- */
 /* cómo se enseña en la lista: la hora delante del título y la repetición delante del detalle; lo guardado no cambia */
 const ver=d=>{if(!d||d.note)return d;const r=repDe(d),h=/^\d\d:\d\d$/.test(d.hora||'')?d.hora:'';if(!r&&!h)return d;const o=Object.assign({},d),c=DOS.parte(String(d.txt).split('\n')[0]);if(h&&!c)o.txt=h+' '+d.txt;const e=[c&&h,r&&texto(r),DET(d.exp)].filter(Boolean).join(' · ');if(e)o.exp=e;return o};
 /* los avisos que tiene que poner el móvil: l = [{id, d: día, h: hora, x: texto}], viv = los que pueden seguir a la vista */
 function avisos(R,t,ya){const l=[],viv=[],S=new Set(),z=(id,d,h,x)=>{const k=base(id)+d;if(d<t||d===t&&h<=ya||S.has(k))return;S.add(k);l.push({id,d,h,x})};
  for(const{id,d}of R){if(!lee(d)||d.done||d.del||!okd(d.date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.hora||''))continue;const x=DOS.quita(String(d.txt).split('\n')[0]).replace(/^\s*[•✓-]\s+/,'').slice(0,200);if(d.date<=t)viv.push(id);z(id,d.date,d.hora,x);
   const r=repDe(d);if(r){let n=rdOf(d);for(let i=0,c=0;c<40&&i<4000;i++){n=sig(r,n);if(n>d.date&&n>=t){z(base(id)+'~'+n,n,d.hora,x);c++}}}}
  l.sort((a,b)=>a.d+a.h<b.d+b.h?-1:1);return{l:l.slice(0,300),viv}}
 return{leer,frase,nueva,edita,cuadra,ver,avisos,texto,sig,pri,ult,base,lee,repDe}})();
