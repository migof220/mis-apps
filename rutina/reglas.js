/* Tareas: lo que DECIDE, igual para el móvil (tareas.html) y el ordenador (tareas-pc.html). Aquí no se pinta nada ni se guarda nada. Usa dos.js (¿…?, documentos).
   t = data de una tarea; T = hoy y D = el día que se mira, 'AAAA-MM-DD' */
window.REGLAS=(()=>{'use strict';
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),mas=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return ymd(d)};

/* ---- tareas: dónde va cada una ---- */
/* en qué día sale una sin hacer: las de antes, hoy; las listas de documentos, solo hoy y solo con estrella; sin fecha, '' */
const dia=(t,T)=>DOS.doble(t)?t.pri?T:'':t.arch||!t.date?'':t.date<T?T:t.date,
/* en qué fila va: 't' la lista del día, 'm' más adelante o sin fecha, 'e' en espera, 'h' hechas, '' en ninguna */
fila=(id,t,D,T)=>{if(t.note)return'';if(t.done)return t.done===D?'h':'';if(D===T){if(DOS.espera(id,t,T))return'e';if(!DOS.doble(t)&&!(dia(t,T)===T))return'm'}return D>=T&&dia(t,T)===D?'t':''},
/* en espera y con su día en hoy: no cuenta como pendiente */espera=(id,t,T)=>DOS.espera(id,t,T)&&dia(t,T)===T;
/* ---- el orden. a y b llevan pri y pos ---- */
/* con estrella, arriba; después, por su sitio */const orden=(a,b)=>(b.pri?1:0)-(a.pri?1:0)||a.pos-b.pos,
/* en más adelante, por fecha y al final lo que no tiene. t y u, sus tareas */ordenMas=(t,u,a,b)=>{const s=x=>x.arch||!x.date?1:0;return s(t)-s(u)||(s(t)?0:t.date<u.date?-1:t.date>u.date?1:0)||orden(a,b)},
/* la lista del móvil, con las citas dentro (vd, de varios días; cv, el día de una cita vieja sin marcar): lo de varios días, lo primero; las viejas sin estrella, lo último */
ordenDia=(a,b)=>{const z=i=>i.cv&&!i.pri?i.cv:'';return!!b.vd-!!a.vd||(b.pri?1:0)-(a.pri?1:0)||(z(a)<z(b)?-1:z(a)>z(b)?1:0)||orden(a,b)},
/* al arrastrar: la que se suelta delante de una con estrella (b) la gana, y la que se suelta detrás de una sin ella (a) la pierde */estrella=(x,a,b)=>b&&b.pri?true:a&&!a.pri?false:!!x.pri,
/* su sitio entre la de arriba (a) y la de abajo (b); null = no hay; p, si está sola */hueco=(a,b,p)=>a==null&&b==null?p:a==null?b-1000:b==null?a+1000:(a+b)/2;

/* ---- tareas: marcar, espera ---- */
/* cómo queda: p = 'h' hecha, 'p' en espera, 'n' sin hacer. pq = estaba en espera al marcarla: al desmarcarla vuelve a estarlo. Desmarcada en otro día (D), se queda en ese */
const tarea=(id,t,p,T,D)=>{const v=Object.assign({},t);if(p==='p'){v.txt=DOS.pon(t.txt);v.pd=T;if(t.arch){delete v.arch;v.date=T}}
 else if(p==='h'){v.done=T;if(DOS.es(id,t))v.txt=DOS.quita(t.txt);if(DOS.ped(id,t))v.pq=1}
 else{delete v.done;if(v.pq)v.txt=DOS.pon(v.txt);delete v.pq;if(!v.arch&&D!==T)v.date=D}return v},
/* ¿se le puede poner «En espera»? */puedeE=(id,t)=>!!t&&DOS.es(id,t)&&!DOS.ped(id,t)&&!DOS.doble(t)&&!t.done,
/* «Ya no espera»: fuera los ¿…? y lo que decía qué falta, y queda en hoy. pos, su sitio si no tenía fecha */
libra=(t,T,pos)=>{const v=Object.assign({},t,{txt:DOS.quita(t.txt),date:T},t.arch?{pos}:{});for(const f of['pd','insiste','falta','desde','arch'])delete v[f];return v},
/* a un día; si no tenía fecha, ya la tiene */aDia=(t,d,pos)=>{const v=Object.assign({},t,{date:d,pos});delete v.arch;return v};

/* ---- citas ---- */
/* una cita: ad = de día entero; a y z, cuándo empieza y acaba; bd, cumpleaños. od = su día; uno = de un solo día: se puede marcar y mover (mv, solo en la app), y la de día entero sin hacer pasa a hoy; vd = de día entero y varios días: solo informa */
const cita=(id,ad,a,z,bd)=>{const od=ad?a:ymd(new Date(a)),uz=ad?'':ymd(new Date(Math.max(+new Date(a),new Date(z)-1))),uno=!bd&&(ad?mas(a,1)>=z:od===uz);return{id,ad,a,z,bd,od,uz,uno,vd:!bd&&!!ad&&!uno}},
/* ¿está en el día d? */en=(c,d)=>c.ad?c.od<=d&&(d<c.z||c.od===d):c.od<=d&&d<=c.uz,
/* ya juntada en una tarea: sus marcas llevan ser y done; no se ve en ningún sitio. La de varios días, en la fila del primer día o en la de cada uno */junta=(...M)=>M.some(m=>m&&m.ser&&m.done);
/* rutinas de día entero (id = uid|fecha): de cada una solo queda pendiente la última que ya ha llegado, esté hecha o no; una movida a mano, mientras no llegue otra. L = [{id, od: su día}]; devuelve si una {id, od, f: día en que sale, mv: movida} sigue pendiente */
const rutina=(L,t)=>{const u={},k=id=>{const i=id.indexOf('|');return i>0?id.slice(0,i):''};L.forEach(x=>{const r=k(x.id);if(r&&x.od<=t&&!(u[r]>x.od))u[r]=x.od});return x=>{const q=u[k(x.id)];return!q||x.od===q||!!x.mv&&x.f>=q}};
/* las de un solo día que salen en el día d. S = Map de clave (id@día) → cita; M(clave) = sus marcas. Da [{k, c, cv}]: cv = su día, si es una vieja sin marcar que ha pasado a hoy.
   En un día pasado no sale la de día entero sin hacer (ya está en hoy) */
const citas=(S,M,d,T)=>{const r=[],C=new Map(),H=mas(T,-31),sigue=d===T&&rutina([...S.values()].filter(c=>c.ad),T);
 for(const[k,c]of S){const m=M(k),f=m.mv||c.od;if(f===d){if(!(d<T&&!m.done&&c.ad&&c.od>=H))r.push({k,c})}
  else if(d===T&&f<T&&!m.done&&c.ad&&c.od>=H&&sigue({id:c.id,od:c.od,f,mv:m.mv})){const q=C.get(c.id);if(!q||q.cv<f)C.set(c.id,{k,c,cv:f})}}
 C.forEach(q=>{for(const[k,c]of S)if(c.id===q.c.id&&(M(k).mv||c.od)>=T)return;r.push(q)});return r};
/* las marcas (m) de una cita al marcarla (on) o desmarcarla: la de un solo día queda hecha en el día en que se marca (mv), no en el suyo; mo recuerda dónde estaba, para devolverla ahí */
const marca=(m,c,T,on)=>{const v=Object.assign({},m);if(on){v.done=1;if(c.uno&&(v.mv||c.od)!==T){v.mo=v.mv||'';v.mv=T}}else{delete v.done;if('mo'in v){if(v.mo)v.mv=v.mo;else delete v.mv;delete v.mo}}return v};
/* el punto de la semana y del calendario: si hay algo por hacer. n = tareas pendientes; L = [{c: cita, done}]; cum = 1, los cumpleaños también (el móvil) */
const punto=(n,L,cum)=>n>0||L.some(x=>!x.done&&(cum||!x.c.bd));

/* ---- juntar al guardar lo de aquí con lo que ha cambiado otro (Claude, el otro aparato) ---- */
const ig=(a,b)=>JSON.stringify(a)===JSON.stringify(b),TX=['txt','tit','exp'];
const dif=(a,b)=>{const s={},r=[];for(const f of new Set([...Object.keys(a),...Object.keys(b)]))if(!ig(a[f],b[f])){if(b[f]!==undefined)s[f]=b[f];else r.push(f)}return{s,r,n:Object.keys(s).length+r.length}};
/* una línea sin su marca: ni casilla, ni ¿…?, ni «pedido el…». c = 1, tampoco la nota de detrás del « · » */
const PF=/(?: · |, )pedido el \d+\/\d+/,CJ=/^\s*(?:-\s\[( |x|X)\]|([•✓-]))\s+(\S.*)$/,PE=/pedido el \d+\/\d+/,
 nuc=(l,c)=>{const m=CJ.exec(l);let x=(m?m[3]:l).replace(PF,'');if(c)x=x.split(' · ')[0];return(m?'•':'')+x.replace(/[¿?]/g,'').trim()},
 est=l=>{const m=CJ.exec(l);return!m?DOS.quita(l)!==l?1:0:m[2]==='✓'||/x/i.test(m[1]||'')?2:DOS.parte('• '+m[3]).e===1?1:0};
/* pone en la línea a la marca que tiene la línea l */
function pone(a,l){const m=CJ.exec(a),e=est(l),tenia=PE.test(a);if(!m)return e?DOS.pon(a):DOS.quita(a);if(m[1]!=null)return a.replace(/\[( |x|X)\]/,e===2?'[x]':'[ ]');if(m[2]==='-')return e===2?a.replace('-','✓'):a;
 for(let i=0;i<2&&est(a)!==e;i++)a=DOS.tog(a);const p=PE.exec(l);return p?a.replace(PE,p[0]):tenia?a:a.replace(PF,'')}
/* b = antes, m = aquí, s = lo nuevo del servidor. Manda s: las casillas de aquí se marcan en su línea, buscándola; lo escrito aquí cambia su línea si nadie más la tocó y, si no, va debajo. Sin b (b null), lo de aquí que no esté va debajo */
function mezcla(b,m,s){const M=m.split('\n'),S=s.split('\n'),B=b==null?S:b.split('\n'),R=[...S],mas=[];let p=0,u=0;while(p<B.length&&p<M.length&&B[p]===M[p])p++;while(u<B.length-p&&u<M.length-p&&B[B.length-1-u]===M[M.length-1-u])u++;
 const quedan=(X,Y)=>{const c=new Map(),en=(Z,i)=>i>=p&&i<Z.length-u&&!(i<B.length-u&&i<M.length-u&&B[i]===M[i]);Y.forEach((l,i)=>en(Y,i)&&c.set(l,(c.get(l)||0)+1));return X.map((l,i)=>({l,i})).filter(x=>{if(!en(X,x.i))return;const q=c.get(x.l)||0;if(q)c.set(x.l,q-1);return!q&&x.l.trim()})};
 const A=quedan(M,B),Q=quedan(B,M),usa=new Set(),par=f=>{const i=Q.findIndex(f);return i<0?null:Q.splice(i,1)[0]};
 const sitio=(o,c)=>{const I=S.map((l,i)=>i).filter(i=>!usa.has(i)&&nuc(S[i],c)===nuc(o.l,c));if(!I.length)return-1;const q=B.slice(0,o.i).filter(l=>nuc(l,c)===nuc(o.l,c)).length;return I[Math.min(q,I.length-1)]};
 const E=A.map(a=>({a,o:par(q=>q.i===a.i&&nuc(q.l)===nuc(a.l))||par(q=>nuc(q.l)===nuc(a.l))})),fuera=l=>{if(!S.includes(l))mas.push(l)};
 E.forEach(x=>{const{a}=x;if(x.o){let j=sitio(x.o);if(j<0)j=sitio(x.o,1);if(j<0){if(est(a.l))fuera(a.l);return}usa.add(j);if(b!=null||est(a.l)>est(S[j]))R[j]=S[j]===x.o.l&&b!=null?a.l:pone(S[j],a.l);return}
  const o=b==null?null:par(q=>q.i===a.i),j=o?S.findIndex((l,i)=>l===o.l&&!usa.has(i)):-1;if(j>=0){usa.add(j);R[j]=a.l}else fuera(a.l)});
 if(b!=null)Q.forEach(o=>{const j=S.findIndex((l,i)=>l===o.l&&!usa.has(i));if(j>=0){usa.add(j);R[j]=null}});
 return[...R.filter(l=>l!=null),...mas].join('\n')}
/* b→m es lo que se hizo aquí; se aplica sobre s campo a campo */
function une(b,m,s){const r=Object.assign({},s);for(const f of new Set([...Object.keys(b||{}),...Object.keys(m)])){if(b?ig(b[f],m[f]):m[f]===undefined)continue;
  if(TX.includes(f)&&s[f]!=null&&!ig(s[f],m[f])&&!(b&&ig(s[f],b[f]))){if(m[f]!=null)r[f]=f==='tit'?s[f].split(' · ').includes(m[f])?s[f]:s[f]+' · '+m[f]:mezcla(b?b[f]||'':null,m[f],s[f])}else if(m[f]===undefined)delete r[f];else r[f]=m[f]}return r}
/* ¿se ha escrito algo, además de marcar? */
const escrito=(b,m)=>TX.some(f=>{if(!m[f]||ig(b[f],m[f]))return false;const N=String(b[f]||'').split('\n').map(l=>nuc(l));return m[f].split('\n').some(l=>l.trim()&&!N.includes(nuc(l)))});
return{dia,fila,espera,orden,ordenMas,ordenDia,estrella,hueco,tarea,puedeE,libra,aDia,cita,en,junta,citas,marca,punto,dif,une,escrito,TX}})();
