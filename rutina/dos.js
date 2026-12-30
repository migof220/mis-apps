/* v177: doble check. Primer toque = pedido: el texto queda entre ¿…? y baja al final de su grupo. Segundo toque = recibido, hecha.
   Vale para las tareas normales y para las listas con data.dos=1 (una casilla por línea de data.exp: «• Cosa · nota», «• ¿Cosa? · nota», «✓ Cosa · nota»).
   Un solo check: avisos y dudas de Claude (cl, ask), listas de casillas en el texto, y las filas gastos-, extractos-, papeles- y retoideas. Las citas tampoco. */
window.DOS=(()=>{
 const Q=/^\s*¿.*\?\s*$/,CAS=/^\s*[•✓]\s/m,uno=/^(gastos|extractos|papeles|retoideas)/,l1=t=>String(t||'').split('\n');
 /* v196: doble check en todo (lo pidió Miguel el 25.12.2026), menos dudas y notas */const es=(id,d)=>!!d&&!d.ask&&!d.note;
 const ped=(id,d)=>es(id,d)&&Q.test(l1(d.txt)[0]);
 const quita=t=>{const L=l1(t);if(Q.test(L[0]))L[0]=L[0].trim().slice(1,-1).trim();return L.join('\n')};
 const pon=t=>{const L=l1(t);L[0]='¿'+L[0].replace(/[¿?]/g,'').trim()+'?';return L.join('\n')};
 const R=/^(\s*)([•✓])\s+(\S.*)$/;
 const parte=l=>{const m=R.exec(l);if(!m)return null;const i=m[3].indexOf(' · '),nom=i<0?m[3]:m[3].slice(0,i),nota=i<0?'':m[3].slice(i+3);return{s:m[1],nom:nom.trim(),nota,e:m[2]==='✓'?2:Q.test(nom)?1:0}};
 const cuando=()=>{const d=new Date();return'pedido el '+d.getDate()+'/'+(d.getMonth()+1)};
 const sin=n=>n.replace(/(^|, )pedido el \d+\/\d+/i,'').trim();
 const tog=l=>{const p=parte(l);if(!p)return l;const n=quita(p.nom),j=(a,b)=>p.s+a+(b?' · '+b:'');
  return p.e===0?j('• '+pon(n),[sin(p.nota),cuando()].filter(Boolean).join(', ')):p.e===1?j('✓ '+n,p.nota):j('• '+n,sin(p.nota))};
 /* orden en pantalla (el texto guardado no se mueve): dentro de cada grupo «## », lo que falta por pedir, lo pedido y lo recibido; y arriba los grupos con algo por pedir */
 const orden=x=>{const G=[{h:[],c:[]}];String(x).split('\n').forEach((l,n)=>{if(l.startsWith('## '))G.push({h:[],c:[]});const g=G[G.length-1],p=parte(l);if(p)g.c.push([n,l,p.e]);else if(l.trim())g.h.push([n,l])});
  const f=g=>g.c.length?Math.min(...g.c.map(c=>c[2])):3;
  return[G[0],...G.slice(1).map((g,i)=>[g,i]).sort((a,b)=>f(a[0])-f(b[0])||a[1]-b[1]).map(a=>a[0])].flatMap(g=>[...g.h,...g.c.map((c,i)=>[c,i]).sort((a,b)=>a[0][2]-b[0][2]||a[1]-b[1]).map(a=>a[0])])};
 /* v194: doble check en todas las listas de la descripción, menos las de Claude (cl, ask), gastos-, extractos-, papeles- y retoideas; data.dos=0 lo quita, 1 lo fuerza */
 const lista=(id,d)=>!!d&&d.dos!==0;
 return{es,ped,pon,quita,parte,tog,orden,lista}})();
/* v254: la primera línea que dice algo del detalle de una tarea o cita, sin signos ni enlaces; las de fecha de aviso se saltan, salvo que no haya otra */
window.DET=x=>{const L=String(x||'').split('\n').map(l=>l.replace(/^\s*(?:#+\s+|[•✓-]\s*(?:\[[ xX]?\]\s*)?)/,'').replace(/\[([^\]]+)\]\(https?:[^)\s]*\)/g,'$1').trim()).filter(l=>l&&!/^[`\-–—=_*•✓]+$/.test(l));
 return L.find(l=>!/^(avisad[oa]|puest[oa] al d[ií]a|actualizad[oa]) el\b/i.test(l))||L[0]||''};
