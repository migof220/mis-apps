/* Jugar con Zuzú: el aviso de la primera vez y los dos juegos de oír. «Toca a Zuzú» está en toca.js; «Zuzú enseña» y «Pilla a Zuzú», en ensena.js.
   Jugar.pon(cual,{fecha,tipo,nombre,visto,alVer,sale}) abre 'ensena', 'pilla', 'esconde', 'dice' o 'toca' a pantalla completa; Jugar.pon(null) lo quita. Solo hay uno a la vez.
   No guarda ni envía nada. El nombre del niño no está aquí: llega de la base de datos, si está. */
(function(){'use strict';
const S=window.Sonido;let ya=null,cual=null;
const CSS=`.jg{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;position:fixed;left:0;top:0;right:0;bottom:0;z-index:80;overflow:hidden;background:#d9ceff;color:#2a2140;font-size:15px;line-height:1.4}
.jg .todo{position:absolute;left:0;top:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:calc(16px + env(safe-area-inset-top)) 20px calc(20px + env(safe-area-inset-bottom));text-align:center}
.jg .todo>*+*{margin-top:14px}.jg p,.jg h2{margin:0}.jg h2{font-size:15px;font-weight:800}.jg .car{background:#fff;border-radius:12px;padding:16px;max-width:360px;width:100%;text-align:left;display:grid;gap:12px}
.jg .bt{display:flex;width:100%;max-width:360px}.jg .bt>*+*{margin-left:8px}html.zz.zz .jg button{flex:1;min-height:44px;border-radius:12px;font-weight:600;background:#6b3fd4;color:#fff;padding:0 12px}html.zz.zz .jg button.s{background:#fff;color:#2a2140}
.jg .osc{background:#07070c;color:#8f8aa8;opacity:0;transition:opacity .5s}.jg .osc.on{opacity:1}.jg .num{font-size:120px;font-weight:800;line-height:1}
.jg .abe{width:min(74vw,46vh);height:min(66.600vw,41.400vh);flex:none}.jg .abe.g{width:min(86vw,56vh);height:min(77.400vw,50.400vh)}.jg .abe .jz{contain:none;overflow:visible}.jg .abe .jz>div{width:100%;height:100%}
.jg .hab .bocaza{display:inline;transform-origin:100px 108px;animation:jgh .34s ease-in-out infinite alternate}.jg .hab .boca{display:none}@keyframes jgh{from{transform:scaleY(.35)}to{transform:none}}
.jg .pal{font-size:64px;font-weight:800;line-height:1.1}.jg .ent{opacity:0;transition:opacity .6s}.jg .ent.on{opacity:1}.jg .ent:not(.on){pointer-events:none}.jg .conf{position:absolute;left:50%;top:42%;width:22px;height:22px;pointer-events:none}`;
const zu=(g,c)=>`<div class="abe ${g?'g':''}"><div class="jz"><div class="zu ${c||''}" style="position:static">${window.Toca.zuzu()}</div></div></div>`;
function pon(c,o){if(c===cual)return;if(ya){const y=ya;ya=null;cual=null;y.quita()}if(!c)return;cual=c;
 if(!document.getElementById('jgcss')){const s=document.createElement('style');s.id='jgcss';s.textContent=CSS;document.head.append(s)}
 const r=document.createElement('div');r.className='jg';r.id='jg';document.body.append(r);window.Toca.css();
 const T=new Set();let j=null,fuera=false;
 const k={r,o,en(ms,f){const t=setTimeout(()=>{T.delete(t);f()},ms);T.add(t);return t},para(){T.forEach(clearTimeout);T.clear()},sale(){if(!fuera)o.sale()}};
 const vis=()=>{if(document.hidden)k.sale()},pag=()=>k.sale();document.addEventListener('visibilitychange',vis);addEventListener('pagehide',pag);
 ya={quita(){fuera=true;k.para();document.removeEventListener('visibilitychange',vis);removeEventListener('pagehide',pag);if(j&&j.quita)j.quita();S.cierra();S.vela(false);r.remove()}};
 const va=()=>{r.innerHTML='';if(c==='toca'){S.abre();j=new window.Toca(r,{fecha:o.fecha,tipo:o.tipo,nombre:o.nombre,sale:k.sale})}else if(c==='ensena'||c==='pilla'){S.abre();j=new window.Ensena(r,{fecha:o.fecha,tipo:o.tipo,nombre:o.nombre,voz:o.voz,solo:c==='pilla'?c:'',sale:k.sale})}else(c==='esconde'?esconde:dice)(k)};
 if(o.visto)va();else{r.innerHTML=`<div class="todo"><div class="car"><h2>Antes de jugar</h2><p>Contigo siempre al lado.</p><p>El móvil, con funda y sin dejárselo para morder.</p><p>${S.ios?'Para que no se salga de la app: «Acceso guiado» (Ajustes, Accesibilidad).':'Para que no se salga de la app: «Fijar aplicación» (Ajustes, Seguridad).'}</p><button>Entendido</button></div></div>`;r.querySelector('button').onclick=()=>{o.alVer();va()}}}

const fin=(k,t,otra)=>{const d=document.createElement('div');d.className='bt ent';d.innerHTML=`<button class="s">Salir</button><button>${t}</button>`;d.firstChild.onclick=k.sale;d.lastChild.onclick=otra;return d};

/* ---- 1 · Zuzú se esconde: 5 segundos para taparlo, y llama cada vez un poco más fuerte, hasta un minuto ---- */
function esconde(k){const r=k.r;let f='listo';
 r.innerHTML=`<div class="todo">${zu()}<p>Cuando salga la cuenta atrás, tápalo con un cojín o un trapo.</p></div>`;const b=fin(k,'Esconder',()=>empieza());b.classList.add('on');r.firstChild.append(b);
 function empieza(){if(f!=='listo'&&f!=='fin')return;f='cuenta';k.para();S.abre();S.vela(true);
  r.innerHTML='<div class="todo osc"><div class="num">5</div></div>';const o=r.firstChild;window.Toca.quieta(o);void o.offsetWidth;o.classList.add('on');
  for(let i=1;i<5;i++)k.en(i*1000,()=>{o.firstChild.textContent=5-i});
  o.addEventListener('pointerdown',()=>{if(f==='llama')gana()});
  k.en(5000,()=>{o.innerHTML='';f='llama';k.en(60000,calla);llama(0)})}
 function llama(i){if(f!=='llama')return;const v=Math.min(1,.3+i*.07);let d;
  if(i%3===2&&S.hayVoz()){d=1.6;S.voz(k.o.nombre?`¡${k.o.nombre}! ¡Estoy aquí!`:'¡Estoy aquí!',v*.85,{no:()=>{S.llama(v)}})}
  else if(i%2){d=S.llama(v)}else d=S.zumba(v,1.5);
  if(navigator.vibrate)try{navigator.vibrate([90,70,90])}catch(e){}
  k.en(d*1000+1500,()=>llama(i+1))}
 function calla(){f='fin';k.para();S.cierra();S.vela(false);r.innerHTML='<div class="todo osc on"><p>Zuzú se ha callado.</p></div>';pie(0)}
 function pie(ms){const b=fin(k,'Otra vez',empieza);r.firstChild.append(b);k.en(ms+30,()=>b.classList.add('on'))}
 function gana(){f='fiesta';k.para();S.calla();if(navigator.vibrate)try{navigator.vibrate(0)}catch(e){}S.alegre();if(k.o.nombre)k.en(1800,()=>S.voz(`¡Muy bien, ${k.o.nombre}!`,.85,{no:()=>{}}));
  r.innerHTML=`<div class="todo ent" style="transition-duration:.35s">${zu(1,'feliz')}</div>`;const d=r.firstChild,z=d.querySelector('.zu');window.Toca.quieta(d.querySelector('.abe'));void d.offsetWidth;d.classList.add('on');
  z.animate([{transform:'none'},{transform:'translateY(-7%) rotate(-9deg) scale(1.05)'},{transform:'none'},{transform:'translateY(-7%) rotate(9deg) scale(1.05)'},{transform:'none'}],{duration:1500,iterations:3,easing:'ease-in-out'});
  for(let i=0;i<16;i++){const e=document.createElement('div');e.className='conf';e.innerHTML=`<svg viewBox="0 0 20 20" width="100%" height="100%"><path d="M10 0L19 5V15L10 20L1 15V5Z" fill="${['#ff5d8f','#ffd02b','#6b3fd4','#58d36b'][i%4]}"/></svg>`;d.append(e);const g=i/16*6.283,x=Math.cos(g)*44,y=Math.sin(g)*34;
   e.animate([{transform:'translate(-50%,-50%) scale(.3)',opacity:0},{transform:`translate(${x*.6}vw,${y*.6}vh) scale(1.2) rotate(120deg)`,opacity:1,offset:.3},{transform:`translate(${x}vw,${y+14}vh) rotate(300deg)`,opacity:0}],{duration:2600,easing:'ease-out'}).onfinish=()=>e.remove()}
  /* los botones salen un poco después, para que la palma no los toque */
  const p=fin(k,'Otra vez',empieza);d.append(p);k.en(2500,()=>{f='fin';p.classList.add('on')});k.en(6000,()=>S.vela(false))}}

/* ---- 2 · Zuzú dice: lo dice, espera 4 segundos, lo repite, espera y pasa al siguiente ---- */
/* el tercero, si se sabe el nombre: # es su sitio */
const L=[['bzzz','zumba'],['¡Hola!',2,'¡Hola, #!'],['¡Guau!','guau'],['Mamá',2],['¡Miau!','miau'],['Más',1],['¡Muuu!','mu'],['Papá',2],['¡Muac!','muac'],['Agua',2],['Adiós',2,'Adiós, #']];
function dice(k){const r=k.r,N=k.o.nombre,txt=x=>N&&x[2]?x[2].replace('#',()=>N):x[0];let i=0,ult=0,vivo,g=[];
 function empieza(){k.para();S.abre();S.vela(true);vivo=true;i=0;ult=-1e9;r.innerHTML=`<div class="todo">${zu()}<div class="pal"></div><p class="av"></p></div>`;const t=r.firstChild;window.Toca.quieta(t);window.Toca.esquina(r,k.sale);
  t.addEventListener('pointerdown',()=>{const n=performance.now();if(!vivo||n-ult<400)return;ult=n;i++;va()});
  k.en(120000,()=>{vivo=false;k.para();S.cierra();S.vela(false);r.innerHTML=`<div class="todo">${zu()}</div>`;const b=fin(k,'Otra vez',()=>{if(!vivo)empieza()});r.firstChild.append(b);k.en(700,()=>b.classList.add('on'))});va()}
 function en(ms,f){g.push(k.en(ms,f))}
 function va(){g.forEach(clearTimeout);g=[];S.calla();const w=txt(L[i%L.length]),e=r.querySelector('.pal');e.textContent=w;e.style.fontSize=Math.min(64,Math.floor((innerWidth-44)/Math.max(...w.split(' ').map(y=>y.length))/.68))+'px';/* un nombre largo también cabe */di();en(5200,di);en(10400,()=>{i++;va()})}
 function di(){const x=L[i%L.length],s=x[1],t=txt(x),z=r.querySelector('.zu'),m=d=>{z.classList.add('hab');en(d*1000,()=>z.classList.remove('hab'))};
  if(typeof s==='string'){m(S[s](.8));return}
  S.voz(t.replace(/[¡!]/g,''),.85,{si:()=>{r.querySelector('.av').textContent='';m(t===x[0]?.9:1.4)},no:()=>{r.querySelector('.av').textContent='Aquí no hay voz en español: dila tú.';m(S.canta(s))}})}
 empieza()}
window.Jugar={pon,abierto:()=>cual}})();
