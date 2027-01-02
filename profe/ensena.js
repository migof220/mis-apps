/* Zuzú enseña: palabras, cucú, gestos y música. Es la pantalla de la tablet y un juego más en los móviles.
   new Ensena(caja,{fecha,tipo,calma,nombre,voz,solo,arriba,tarde,espera,sale,alCalma}) · .quita() lo desmonta. Necesita jardin.js y toca.js; sonido.js y voz.js, si están.
   tarde: la ✕ no está hasta que Zuzú se duerme, para que él no se salga jugando (la tablet).
   arriba: los píxeles de arriba donde no se pinta nada (la franja de «rec») · espera: no empieza hasta que la tocan · sale('x'|'oculta').
   nombre y voz (el nombre dicho por Zuzú, mp3): de la base de datos, nunca de aquí · solo:'pilla' juega solo a «Pilla a Zuzú».
   Lo que él toca decide lo siguiente; si no toca, sigue sola. Nada está mal, nada se guarda y nada se escribe en la pantalla.
   Crece con el calendario (HOY), no con datos de nadie. Vale en Chromium 76. */
(function(){'use strict';
const DURA=150000,NADA=new Proxy({},{get:()=>()=>0}),S=()=>window.Sonido||NADA;
const K='stroke="#2a2140" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"',ojo=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#1b1d21"/><circle cx="${x+r*.35}" cy="${y-r*.35}" r="${r*.34}" fill="#fff"/>`,svg=h=>`<svg viewBox="0 0 200 200" width="100%" height="100%">${h}</svg>`;
/* ---- las cosas: dibujos nuestros ---- */
const COSA={
 perro:`<path d="M52 62Q14 50 16 104Q20 134 44 126Z" fill="#9a5b2e" ${K}/><path d="M148 62Q186 50 184 104Q180 134 156 126Z" fill="#9a5b2e" ${K}/><path d="M100 34C152 34 164 78 160 116C156 156 130 174 100 174C70 174 44 156 40 116C36 78 48 34 100 34Z" fill="#e8a862" ${K}/><path d="M128 52Q154 62 150 98Q132 108 118 92Q112 66 128 52Z" fill="#9a5b2e"/>${ojo(74,90,11)}${ojo(128,84,11)}<ellipse cx="100" cy="134" rx="36" ry="28" fill="#fff3e0"/><path d="M84 112Q100 104 116 112Q114 128 100 130Q86 128 84 112Z" fill="#1b1d21"/><path d="M100 130V140M78 140Q90 152 100 140Q110 152 122 140" fill="none" ${K}/><path d="M92 147Q100 150 108 147Q112 170 100 170Q88 170 92 147Z" fill="#ff7d8f" ${K}/>`,
 gato:`<path d="M42 84L34 24L82 48ZM158 84L166 24L118 48Z" fill="#8b93a7" ${K}/><path d="M48 62L46 42L64 50ZM152 62L154 42L136 50Z" fill="#ffb3c1"/><ellipse cx="100" cy="108" rx="68" ry="62" fill="#aab2c5" ${K}/><path d="M100 47V70M82 50L86 70M118 50L114 70" ${K} fill="none" stroke="#6d7590"/><g fill="#d8f07a" ${K}><ellipse cx="72" cy="100" rx="15" ry="17"/><ellipse cx="128" cy="100" rx="15" ry="17"/></g><ellipse cx="72" cy="100" rx="5.500" ry="13" fill="#1b1d21"/><ellipse cx="128" cy="100" rx="5.500" ry="13" fill="#1b1d21"/><path d="M92 122H108L100 131Z" fill="#ff7d8f" ${K}/><path d="M100 131Q96 146 82 142M100 131Q104 146 118 142M20 112L50 118M18 134L50 130M180 112L150 118M182 134L150 130" fill="none" ${K}/>`,
 pelota:`<circle cx="100" cy="100" r="78" fill="#fff" ${K}/><path d="M100 22A78 78 0 0 1 167.500 61Q128 66 100 100Z" fill="#ff5d8f"/><path d="M167.500 139A78 78 0 0 1 100 178Q84 140 100 100Q140 108 167.500 139Z" fill="#2f8bff"/><path d="M32.500 139A78 78 0 0 1 32.500 61Q78 66 100 100Q64 108 32.500 139Z" fill="#ffc21a"/><circle cx="100" cy="100" r="78" fill="none" ${K}/><circle cx="100" cy="100" r="15" fill="#58d36b" ${K}/><path d="M54 48Q66 36 80 33" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`,
 agua:`<path d="M44 30H156L142 166Q141 176 130 176H70Q59 176 58 166Z" fill="#eefaff" ${K}/><path d="M50 78Q66 66 83 78T117 78T150 78L141 163Q140 170 130 170H70Q60 170 59 163Z" fill="#45b6ff"/><path d="M50 78Q66 66 83 78T117 78T150 78" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><g fill="#bfe8ff"><circle cx="82" cy="120" r="8"/><circle cx="116" cy="140" r="10"/><circle cx="108" cy="102" r="5"/></g><path d="M44 30H156L142 166Q141 176 130 176H70Q59 176 58 166Z" fill="none" ${K}/><path d="M62 48L66 92" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`,
 flor:`<path d="M100 120Q96 160 100 196" fill="none" stroke="#2a2140" stroke-width="15" stroke-linecap="round"/><path d="M100 120Q96 160 100 196" fill="none" stroke="#1f8f4a" stroke-width="8" stroke-linecap="round"/><path d="M102 172Q134 138 152 154Q146 182 102 182Z" fill="#54c96b" ${K}/>${Array.from({length:8},(_,i)=>`<ellipse cx="100" cy="36" rx="22" ry="28" fill="#ff6fb0" ${K} transform="rotate(${i*45} 100 82)"/>`).join('')}<circle cx="100" cy="82" r="31" fill="#ffd02b" ${K}/>${ojo(89,78,5)}${ojo(111,78,5)}<path d="M88 91Q100 102 112 91" fill="none" ${K}/>`,
 sol:`${Array.from({length:10},(_,i)=>`<path d="M88 34L100 6L112 34Z" fill="#ff9f1a" ${K} transform="rotate(${i*36} 100 100)"/>`).join('')}<circle cx="100" cy="100" r="58" fill="#ffdc3a" ${K}/>${ojo(80,92,8)}${ojo(120,92,8)}<path d="M78 114Q100 138 122 114" fill="none" ${K}/><g fill="#ff9f6b"><circle cx="64" cy="108" r="8"/><circle cx="136" cy="108" r="8"/></g>`,
 pato:`<path d="M34 108Q54 122 84 108Q92 98 88 84Q72 62 90 42Q112 24 136 40Q154 56 144 82Q140 92 150 104Q174 112 172 132Q166 164 112 166Q46 166 34 108Z" fill="#ffd93b" ${K}/><path d="M146 58Q176 58 184 70Q172 84 145 78Z" fill="#ff8a2b" ${K}/>${ojo(122,58,8)}<path d="M76 122Q104 106 126 124Q116 150 90 146Q76 140 76 122Z" fill="#ffc21a" ${K}/><path d="M12 168Q32 156 52 168T92 168T132 168T188 168" fill="none" stroke="#45b6ff" stroke-width="10" stroke-linecap="round"/>`,
 coche:`<path d="M14 136V108Q16 96 32 94L52 62Q58 52 70 52H122Q132 52 138 60L160 92Q184 94 186 110V136Z" fill="#ff4b4b" ${K}/><path d="M60 90L72 68H94V90ZM106 90V68H120L136 90Z" fill="#c9f0ff" ${K}/><path d="M14 116H186" stroke="#2a2140" stroke-width="4" opacity=".35"/><circle cx="176" cy="108" r="7" fill="#ffe36b" ${K}/><g fill="#3a3550" ${K}><circle cx="56" cy="138" r="24"/><circle cx="146" cy="138" r="24"/></g><g fill="#fff"><circle cx="56" cy="138" r="10"/><circle cx="146" cy="138" r="10"/></g>`,
 luna:`<path d="M126 20Q52 24 46 96Q46 172 126 182Q84 150 86 100Q88 50 126 20Z" fill="#ffe98a" ${K}/><path d="M56 92Q64 100 72 93" fill="none" ${K}/><path d="M60 122Q68 130 77 122" fill="none" ${K}/><path d="M150 52L157 70L176 72L161 84L166 103L150 92L134 103L139 84L124 72L143 70Z" fill="#fff6c9" ${K}/>`,
 manzana:`<path d="M100 62C80 42 30 48 30 104C30 148 60 180 84 178Q100 172 116 178C140 180 170 148 170 104C170 48 120 42 100 62Z" fill="#ff4f5e" ${K}/><path d="M100 64Q96 40 106 24" fill="none" stroke="#2a2140" stroke-width="8" stroke-linecap="round"/><path d="M108 42Q128 14 156 26Q146 54 108 42Z" fill="#58d36b" ${K}/><path d="M50 92Q54 76 68 72" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>${ojo(80,112,7)}${ojo(120,112,7)}<path d="M84 130Q100 146 116 130" fill="none" ${K}/>`};
const ORDEN=['perro','pelota','agua','gato','flor','sol','pato','coche','luna','manzana'];
const DICE={perro:'El perro',gato:'El gato',pelota:'La pelota',agua:'El agua',flor:'La flor',sol:'El sol',pato:'El pato',coche:'El coche',luna:'La luna',manzana:'La manzana',hola:'¡Hola!',adios:'¡Adiós!',bravo:'¡Bravo!',beso:'¡Un beso!',cucu:'¡Aquí estoy!',donde:'¿Dónde está Zuzú?',bien:'¡Muy bien!',noches:'Buenas noches.',cantar:'¡A cantar!',aqui:'¡Estoy aquí!',coges:'¡A ver si me coges!',puedes:'¡No puedes pillarme!',ven:'¡Ven a por mí!',casi:'¡Casi, casi!',otra:'¡Otra vez!',pillaste:'¡Me pillaste!',risa:'¡Qué risa!'};
/* donde siempre dice el nombre, si lo sabe. En «Pilla», una sí y otra no */
const CON={hola:1,adios:1,bien:1,noches:1},LLAMA=['aqui','coges','puedes','ven'],COGIDA=['pillaste','risa','otra','pillaste','casi'];
/* ---- sus sonidos: todos suaves ---- */
const nt=(f,en,v,d)=>S().son({w:'triangle',f:[[0,f]],v:v||.3,d:d||.6,a:.03,cae:1,en:en||0});
const SUENA={perro:()=>S().guau(),gato:()=>S().miau(),
 pelota(){[0,.34,.6].forEach((e,i)=>S().son({f:[[0,300-i*20],[.07,200],[.2,260]],v:.5-i*.13,d:.24,a:.02,s:.14,en:e}))},
 agua(){[420,520,460,600].forEach((f,i)=>S().son({f:[[0,f*.7],[.1,f*1.25]],v:.36,d:.15,a:.03,s:.08,en:i*.2}))},
 flor(){[523,659,784].forEach((f,i)=>nt(f,i*.17))},sol(){[262,330,392,523].forEach((f,i)=>nt(f,i*.1,.22,1.4))},
 pato(){[0,.34].forEach(e=>S().son({w:'sawtooth',f:[[0,330],[.2,250]],lp:[[0,900],[.08,1700],[.2,800]],q:5,v:.34,d:.22,a:.03,s:.1,en:e}))},
 coche(){S().son({w:'sawtooth',f:[[0,80],[.5,130],[1.2,95]],lp:[[0,350],[.5,800],[1.2,350]],v:.55,d:1.3,a:.15,s:.4,tr:17})},
 luna(){[392,330,294].forEach((f,i)=>nt(f,i*.4,.26,1))},manzana(){[0,.26].forEach(e=>S().son({w:'triangle',f:[[0,240],[.12,150]],lp:[[0,1400],[.12,500]],v:.5,d:.16,a:.02,s:.1,en:e}))}};
const MUEVE={pelota:[['translateY(0) scale(1)',0],['translateY(4%) scale(1.06,.92)',.12],['translateY(-16%) scale(.98,1.03)',.38],['translateY(3%) scale(1.05,.94)',.62],['translateY(-6%)',.8],['none',1]],sol:[['rotate(0)',0],['rotate(36deg) scale(1.06)',.5],['rotate(72deg)',1]],coche:[['none',0],['translateX(-7%) rotate(-2deg)',.3],['translateX(8%) rotate(1deg)',.7],['none',1]]},MV=[['none',0],['rotate(-7deg) scale(1.05)',.25],['rotate(6deg) scale(1.05)',.55],['rotate(-3deg) scale(1.02)',.8],['none',1]];
/* ---- canciones nuestras: [nota de la escala, tiempos] ---- */
const ESC=[262,294,330,392,440,523,587,659,784],CANTA=[
 [[0,1],[2,1],[3,1],[2,1],[4,1],[3,2],[2,1],[3,1],[4,1],[5,1],[4,2],[3,1],[4,1],[3,1],[2,1],[1,1],[2,2],[0,1],[1,1],[2,1],[1,1],[0,3]],
 [[5,2],[4,1],[3,2],[4,1],[3,1],[2,1],[1,2],[2,1],[3,2],[5,1],[4,2],[3,1],[2,1],[1,1],[2,1],[0,3]]];
/* manos, solo para los gestos */
const MANO='<g stroke="#1b1d21" stroke-width="6" stroke-linecap="round" fill="#ffd02b"><g class="mano sal"><path d="M154 122L180 92"/><circle cx="185" cy="82" r="14"/></g><g class="mano sal q"><path d="M46 122L24 140"/><circle cx="19" cy="145" r="12"/></g><g class="mano apl i"><path d="M46 124L78 140"/><circle cx="84" cy="140" r="14"/></g><g class="mano apl d"><path d="M154 124L122 140"/><circle cx="116" cy="140" r="14"/></g><g class="mano bes"><circle cx="126" cy="122" r="13"/></g></g></svg>';
const CSS=`.zen{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;background:#0f1012}.zen,.zen *{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.zen .es{position:absolute;left:0;right:0;bottom:0;overflow:hidden}.zen .es>div{position:absolute;left:0;top:0;right:0;bottom:0}.zen .jz.cap{background:none;pointer-events:none;contain:none}
.zen .cap .zz{transform-origin:0 0;transition:transform 1s cubic-bezier(.35,.05,.25,1)}.zen .co{transition:transform .7s cubic-bezier(.3,.1,.3,1),opacity .5s;opacity:0;transform:scale(.5);z-index:2}.zen .co.on{opacity:1;transform:none}.zen .co>div{width:100%;height:100%;will-change:transform}
.zen .co.hal:before{content:'';position:absolute;left:-9%;top:-9%;width:118%;height:118%;border-radius:50%;background:#fff;opacity:.9}.zen .co>div{position:relative}.zen .tapa{z-index:4}.zen .fz{z-index:5}
.zen .hab .bocaza{display:inline;transform-origin:100px 108px;animation:enh .34s ease-in-out infinite alternate}.zen .hab .boca{display:none}@keyframes enh{from{transform:scaleY(.35)}to{transform:none}}
.zen .mano{display:none}.zen .g-hola .sal,.zen .g-adios .sal,.zen .g-bravo .apl,.zen .g-beso .bes{display:inline}.zen .mano.sal{transform-origin:154px 122px}.zen .g-hola .sal:not(.q),.zen .g-adios .sal:not(.q){animation:ens .5s ease-in-out infinite alternate}@keyframes ens{from{transform:rotate(-16deg)}to{transform:rotate(20deg)}}
.zen .g-bravo .apl.i{animation:eni .32s ease-in-out infinite alternate}.zen .g-bravo .apl.d{animation:end .32s ease-in-out infinite alternate}@keyframes eni{from{transform:translateX(-20px)}to{transform:translateX(3px)}}@keyframes end{from{transform:translateX(20px)}to{transform:translateX(-3px)}}
.zen .g-beso .bes{animation:enb 1.5s ease-in-out infinite alternate}@keyframes enb{0%,35%{transform:none}100%{transform:translate(52px,-16px)}}
.zen .noche{background:#07080c;opacity:0;pointer-events:none;transition:opacity 12s linear;z-index:8}.zen.due .noche{opacity:.94}.zen.calma .ala,.zen.calma .vai,.zen.fin *{animation:none!important}.zen .bal{animation:enw 1.3s ease-in-out infinite alternate}@keyframes enw{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}.zen .zz>div{transform-origin:50% 60%}`;
const dias=f=>Math.max(0,Math.round((Date.parse(f+'T12:00Z')-Date.parse('2027-01-02T12:00Z'))/864e5)),CORA='<svg viewBox="0 0 100 90" width="100%" height="100%"><path d="M50 84C10 56 4 34 14 18C26 2 44 8 50 24C56 8 74 2 86 18C96 34 90 56 50 84Z" fill="#ff5d7d" stroke="#2a2140" stroke-width="5" stroke-linejoin="round"/></svg>';
/* cuatro palabras a la vez; cada 4 días entra una nueva y sale la más vieja */
const palabras=f=>{const k=Math.floor(dias(f)/4);return[0,1,2,3].map(i=>ORDEN[(k+i)%ORDEN.length])};

class Ensena{
 constructor(el,o){const q=window.Toca;if(!document.getElementById('encss')){const s=document.createElement('style');s.id='encss';s.textContent=CSS;document.head.append(s)}
  this.o=o;const r=this.r=document.createElement('div');r.className='zen'+(o.calma?' calma':'');r.innerHTML='<div class="es" style="top:'+(o.arriba||0)+'px"><div class="cam"></div><div class="jz cap"></div><div class="noche"></div></div>';el.append(r);q.quieta(r);
  this.e=r.firstChild;this.cap=this.e.children[1];this.T=[];this.E=[];this.pt={};this.fl=0;this.ip=0;this.ig=0;this.im=0;this.nc=0;this.q=0;this.W=0;
  this.zz=document.createElement('div');this.zz.className='zz';this.zz.innerHTML='<div>'+q.zuzu().replace('</svg>',MANO)+'</div>';this.cap.append(this.zz);this.zi=this.zz.firstChild;
  this.jar=new q.Campo(this.e.firstChild,{fecha:o.fecha,tipo:o.tipo,calma:!!o.calma});this.jar.alPintar=()=>this.mide();this.mide();
  this.zz.style.transitionDuration='0s';this.sx=()=>{};const x=this.equis=()=>{this.sx=q.esquina(r,()=>this.sale('x'))};if(!o.tarde)x();
  this.e.addEventListener('pointerdown',e=>{this.pt[e.pointerId]=[e.clientX,e.clientY,performance.now()];this.toque(e.clientX,e.clientY)});
  this.e.addEventListener('pointermove',e=>{const p=this.pt[e.pointerId];if(!p)return;const d=Math.hypot(e.clientX-p[0],e.clientY-p[1]),t=performance.now();if(d>70&&t-p[2]>200){this.pt[e.pointerId]=[e.clientX,e.clientY,t];this.fondo((e.clientX-this.x0)/this.ex,(e.clientY-this.y0)/this.ex)}});
  for(const k of['pointerup','pointercancel'])this.e.addEventListener(k,e=>{delete this.pt[e.pointerId];this.suelta()});this.e.addEventListener('touchend',()=>this.suelta());
  this.vis=()=>{if(document.hidden)this.sale('oculta')};document.addEventListener('visibilitychange',this.vis);this.pag=()=>this.sale('oculta');addEventListener('pagehide',this.pag);
  if(!o.espera)this.empieza()}
 empieza(){if(this.va)return;this.va=true;this.t0=performance.now();S().vela(true);this.en(DURA+15000,()=>this.duerme());if(!this.o.calma)this.ve();this.hola()}
 hola(){this.o.solo?this.esc(this.o.solo):this.esc('gesto','hola')}
 /* menos de 24 imágenes por segundo: se queda en suave */
 ve(){this.en(3000,()=>{let n=0;const t=performance.now(),f=x=>{if(this.fuera)return;n++;if(x-t<3000)return requestAnimationFrame(f);if(n/(x-t)*1000<24&&!document.hidden)this.suave()};requestAnimationFrame(f)})}
 suave(){this.o.calma=true;this.r.classList.add('calma');this.jar.o.calma=true;this.jar.estado();if(this.o.alCalma)this.o.alCalma()}
 en(ms,f){this.T.push(setTimeout(f,ms))}
 ee(ms,f){this.E.push(setTimeout(f,ms))}
 sale(m){if(this.fuera)return;if(m==='oculta'&&this.due&&this.o.arriba){S().cierra();return}this.quita();if(this.o.sale)this.o.sale(m)}
 mide(){const c=this.e.getBoundingClientRect();if(!c.width)return;const a=this.W,b=this.H;this.W=this.e.clientWidth;this.H=this.e.clientHeight;this.ex=c.width/this.W||1;this.x0=c.left;this.y0=c.top;const{W,H}=this,h=this.hor=W>H;
  this.Z=Math.min(h?H*.5:W*.5,h?W*.32:H*.28);this.M=Math.min(W*.92,H*.98);this.zz.style.width=this.M+'px';this.zz.style.height=this.M*.9+'px';this.C=h?[W*.64,H*.5,Math.min(H*.74,W*.5)]:[W*.5,H*.36,Math.min(W*.76,H*.42)];this.P=h?[W*.2,H*.54]:[W*.5,H*.8];
  if(a&&(a!==this.W||b!==this.H)){if(this.due)this.pz(this.P[0],this.P[1],1);else if(this.cu)this.esc(this.cu[0],this.cu[1])}else if(!a)this.pz(this.P[0],this.P[1],1)}
 pz(x,y,s,d){const z=this.Z*s;this.X=x;this.Y=y;this.sz=s;this.zz.style.transitionDuration=(d||1)+'s';this.zz.style.transform=`translate(${(x-z/2).toFixed(1)}px,${(y-z*.45).toFixed(1)}px) scale(${(z/this.M).toFixed(4)})`}
 cl(k,si){this.zi.classList[si?'add':'remove'](k)}
 /* primero su voz propia, la misma en todos los sitios; si no está, la del móvil */
 di(k,con){const n=this.o.nombre,v=this.o.voz,c=!!n&&(con||!!CON[k]),m=()=>{this.cl('hab',true);clearTimeout(this.th);this.th=setTimeout(()=>this.cl('hab',false),c?1900:1200)},t=c?'¡'+n+'! '+DICE[k]:DICE[k];
  S().calla();this.ud=performance.now();if(!window.Sonido||S().mudo())return;const f=()=>{if(S().clip(k,.8,c?v:''))m();else return false;return true};
  if(c&&!v)return S().voz(t,.85,{si:m,no:f});if(!f())S().voz(t,.85,{si:m,no:()=>{}})}
 /* ---- qué toca ahora ---- */
 limpia(){this.zz.style.transitionTimingFunction='';this.E.forEach(clearTimeout);this.E=[];clearTimeout(this.tl);clearTimeout(this.th);this.zi.className='';this.zz.style.zIndex='';for(const e of this.cap.querySelectorAll('.co')){e.classList.remove('on');setTimeout(()=>e.remove(),600)}this.obj=null}
 esc(c,x){if(this.fuera||this.due)return;this.vu=0;this.limpia();S().calla();this.cu=[c,x];this.ge=null;this.fin=performance.now();this[c](x)}
 sig(){const solo=this.o.solo;if(performance.now()-this.t0>DURA-15000)return this.cu[1]==='adios'?this.duerme():this.esc('gesto','adios');
  if(solo)return this.esc(solo);const g=this.ge,a=this.cu[0];if(!this.p1){this.p1=true;return this.esc('pilla')}this.rep=g&&a===this.ult?(this.rep||0)+1:0;this.ult=a;let c;
  if(g==='cosa'&&this.rep<3)c='pal';else if(g==='zuzu'&&this.rep<3)c=a==='pilla'?'cucu':a==='cucu'?'gesto':'pilla';else if(g==='fondo'&&a!=='mus')c='mus';
  else c=['pal','cucu','pal','mus','pal','gesto','pal','pilla'][this.nc++%8];
  this.esc(c)}
 cosa(h,s,cl,x,y){const e=document.createElement('div');e.className='co '+(cl||'');e.style.cssText=`left:${x-s/2}px;top:${y-s/2}px;width:${s}px;height:${s}px`;e.innerHTML='<div>'+h+'</div>';this.cap.insertBefore(e,this.zz);void e.offsetWidth;e.classList.add('on');return e}
 pal(p){const L=palabras(this.o.fecha);p=p||L[this.ip++%L.length];this.cu[1]=p;this.pal_=p;const[x,y,s]=this.C;this.pz(this.P[0],this.P[1],1);this.obj=this.cosa(svg(COSA[p]),s*.84,'hal',x,y);
  this.ee(900,()=>this.di(p));this.ee(3500,()=>this.di(p));this.ee(6000,()=>this.anima());this.acaba(10500)}
 acaba(ms){clearTimeout(this.ta);this.ta=setTimeout(()=>this.sig(),ms);this.E.push(this.ta)}
 anima(){if(!this.obj)return;const p=this.pal_;S().calla();(SUENA[p]||(()=>0))();this.obj.firstChild.animate((MUEVE[p]||MV).map(([t,o])=>({transform:t,offset:o,easing:'ease-in-out'})),{duration:1300})}
 cucu(){const{W,H}=this,n=this.nq=(this.nq||0)+1,F=window.Jardin.FLOR,k=Object.keys(F)[n%5],c=window.Jardin.COL[n%7],s=Math.min(W*.6,H*.62),x=this.hor?W*[.5,.3,.7][n%3]:W*.5,y=this.hor?H*.52:H*.46;
  const f=this.cosa(`<svg viewBox="0 0 100 100" width="100%" height="100%" style="overflow:visible"><path d="M50 84V320" stroke="#2a2140" stroke-width="13"/><path d="M50 84V320" stroke="#1f8f4a" stroke-width="7.500"/>${F[k](c[0],c[1])}</svg>`,s,'tapa',x,y);this.f=f;
  const g=Math.min(1,s*.62/this.Z);this.ee(700,()=>this.pz(x,y-s*.1,g,1.1));this.ee(2000,()=>{this.fuera_=false;this.di('donde')});this.fuera_=true;
  this.salir=()=>{if(this.fuera_)return;this.fuera_=true;clearTimeout(this.ts);this.zz.style.zIndex=6;this.pz(x,y-s*.16,this.hor?1.05:1,.7);this.cl('feliz',true);S().calla();nt(587,0,.34,.3);nt(466,.3,.34,.5);this.ee(850,()=>this.di('cucu'));this.acaba(4200)};
  this.ts=setTimeout(this.salir,6200);this.E.push(this.ts)}
 gesto(g){g=g||['bravo','beso','hola'][this.ig++%3];this.cu[1]=g;const{W,H}=this,z=this.hor?1.35:1.5;this.pz(W*.5,H*.5,z);
  const haz=()=>{this.zi.className='g-'+g;this.di(g);if(g==='bravo')for(let i=0;i<5;i++)this.ee(1100+i*330,()=>S().son({f:[[0,330],[.08,210]],v:.3,d:.12,a:.02,s:.07}));if(g==='beso'){this.ee(1000,()=>S().muac());this.ee(900,()=>this.vuela())}this.ee(3000,()=>{this.zi.className=''})};
  this.ee(900,haz);if(g==='adios'){this.acaba(4600);return}
  this.ee(6200,haz);this.celebra=()=>{if(this.ya===this.cu)return;this.ya=this.cu;this.E.forEach(clearTimeout);this.E=[];this.zi.className='feliz';S().calla();S().alegre();this.ee(1700,()=>this.di('bien'));this.acaba(4200)};
  this.ee(g==='hola'?10000:12400,()=>this.celebra())}
 /* ---- Pilla a Zuzú: grande, quieta y mirándole; al tocarla vuela a otro sitio y le espera ---- */
 caja_(){const{W,H}=this,w=Math.min(W*.62,H*.8);return{w,x0:w/2+8,x1:W-w/2-8,y0:w*.47+8,y1:H-w*.47-8}}
 tope(){return Math.max(this.W,this.H)*1.15}/* píxeles por segundo, lo más deprisa que llega a ir */
 irse(x,y,s){const r=this.zz.getBoundingClientRect(),e=this.e.getBoundingClientRect(),X=(r.left+r.width/2-e.left)/this.ex,Y=(r.top+r.height/2-e.top)/this.ex,d=Math.hypot(x-X,y-Y)+Math.abs(r.width/this.ex-s*this.Z)*.7,t=Math.max(.5,d*1.95/this.tope());
  this.zz.style.transitionTimingFunction='ease-in-out';this.pz(x,y,s,t);this.vu=performance.now()+t*1000;return t*1000}
 pilla(){const c=this.caja_();this.ra=0;this.zz.style.zIndex=3;this.irse(this.W/2,this.H/2,c.w/this.Z);this.zi.className='bal';this.pin=performance.now();this.pto=this.pin;this.llama_(1100);if(!this.o.solo)this.acaba(32000)}
 frase(L){let k;do k=L[Math.floor(Math.random()*L.length)];while(k===this.uf);this.uf=k;this.nf=(this.nf||0)+1;this.di(k,this.nf%2===1)}
 /* le llama cada pocos segundos; si lleva un rato sin tocarla, vuelve al centro y crece */
 llama_(ms){clearTimeout(this.tl);this.tl=setTimeout(()=>{if(this.cu[0]!=='pilla'||this.due)return;
   if(performance.now()-this.pto>11000&&!this.gr){this.gr=true;this.ra=0;this.irse(this.W/2,this.H/2,Math.min(this.W*.86,this.H*.96)/this.Z);this.llama_(900);return}
   this.zi.className='bal g-hola';this.ee(1700,()=>this.cl('g-hola',false));this.frase(LLAMA);this.ee(2600,()=>{if(performance.now()>this.vu)S().zumba(.3,1)});this.llama_(5600)},ms);this.E.push(this.tl)}
 cogida(){const c=this.caja_(),t=performance.now();this.pto=t;this.gr=false;this.ra++;const far=Math.hypot(c.x1-c.x0,c.y1-c.y0),q=Math.min(1,.42+this.ra*.09)*far;let m=null;
  for(let i=0;i<24;i++){const a=i/24*6.283+Math.random()*.2,x=Math.max(c.x0,Math.min(c.x1,this.X+Math.cos(a)*q)),y=Math.max(c.y0,Math.min(c.y1,this.Y+Math.sin(a)*q)),e=Math.abs(Math.hypot(x-this.X,y-this.Y)-q)+Math.random()*q*.25;if(!m||e<m[0])m=[e,x,y]}
  const dt=this.irse(m[1],m[2],c.w/this.Z);this.cl('feliz',true);this.ee(dt+500,()=>this.cl('feliz',false));
  const ha=t-(this.ud||-9e3)>3400;if(ha||t-(this.uh||-9e3)>1200){this.uh=t;if(ha)S().calla();if(ha||!S().hablando())[659,587,698,587].forEach((f,i)=>nt(f,i*.13,.26,.2))}if(ha)this.ee(620,()=>this.frase(COGIDA));this.llama_(dt+(ha?4300:3400));
  if(!this.o.solo&&t-this.pin<60000)this.acaba(Math.max(9000,32000-(t-this.pin)))}
 vuela(){const s=this.Z*.34,e=document.createElement('div');e.className='fz';e.style.cssText=`position:absolute;left:${this.X+this.Z*.35}px;top:${this.Y-this.Z*.2}px;width:${s}px;height:${s*.9}px`;e.innerHTML=CORA;this.cap.append(e);e.animate([{transform:'scale(.3)',opacity:0},{transform:'translate(30%,-40%) scale(1)',opacity:1,offset:.3},{transform:'translate(110%,-170%) scale(1.15)',opacity:0}],{duration:2400,easing:'ease-out'}).onfinish=()=>e.remove()}
 mus(){const m=CANTA[this.im++%CANTA.length],{W,H}=this;this.pz(W*.5,H*.5,1.1);this.ee(900,()=>this.di('cantar'));let t=2500;
  m.forEach(([i,b],j)=>{this.ee(t,()=>{nt(ESC[i],0,.32,.3+b*.35);this.cl('feliz',j%8>4);this.pz(W*(.3+.4*(j%2)),H*(.66-.036*i),1.1,.5)});t+=b*430});this.acaba(t+900)}
 /* ---- lo que él toca ---- */
 suelta(){if(S().parado()){S().despierta();if(!this.oida&&this.va&&!this.due){this.oida=true;this.T.push(setTimeout(()=>this.hola(),80))}}}
 toque(cx,cy){if(this.due||this.fuera)return;if(!this.va)return this.empieza();const x=(cx-this.x0)/this.ex,y=(cy-this.y0)/this.ex,t=performance.now(),[ox,oy,s]=this.C,z=this.Z*this.sz*.5,c=this.cu[0];
  if(this.obj&&Math.hypot(x-ox,y-oy)<s*.5){this.ge='cosa';if(t-(this.tc||-9e3)<1900)return this.flor(x,y);this.tc=t;this.E.forEach(clearTimeout);this.E=[];this.anima();this.ee(1300,()=>this.di(this.pal_));this.acaba(Math.max(4200,Math.min(5500,24000-(t-this.fin))));return}
  if(c==='pilla'){this.ge='zuzu';if(t<this.vu)return;if(Math.hypot(x-this.X,y-this.Y)<z*1.15+50)return this.cogida();return this.fondo(x,y)}
  if(c==='cucu'&&!this.fuera_){this.ge='zuzu';this.salir();return}
  if(c==='gesto'&&this.celebra&&this.cu[1]!=='adios'&&t-this.fin>1500){this.ge=this.ge||'zuzu';this.celebra();return this.flor(x,y)}
  if(Math.hypot(x-this.X,y-this.Y)<z){this.ge='zuzu';if(t-(this.tz||-9e3)>900){this.tz=t;this.cl('feliz',true);setTimeout(()=>this.cl('feliz',false),1200);nt(659,0,.26,.3);nt(784,.14,.26,.5)}return this.flor(x,y)}
  this.ge='fondo';this.fondo(x,y)}
 fondo(x,y){if(this.due||this.fuera||!this.va)return;S().nota(x/this.W);this.flor(x,y)}
 flor(x,y){const t=performance.now();if(this.fl>=(this.o.calma?4:8)||t-(this.tf||-9e3)<(this.o.calma?160:70)||y<0)return;this.tf=t;this.fl++;const s=Math.min(this.W,this.H)*.17,F=window.Jardin.FLOR,k=Object.keys(F)[this.q%5],c=window.Jardin.COL[this.q++%7],e=document.createElement('div');e.className='fz';
  e.style.cssText=`position:absolute;left:${(x-s/2).toFixed(1)}px;top:${Math.max(0,y-s/2).toFixed(1)}px;width:${s}px;height:${s}px`;e.innerHTML=`<svg viewBox="0 -4 100 100" width="100%" height="100%">${F[k](c[0],c[1])}</svg>`;this.cap.append(e);
  e.animate([{transform:'scale(.1)',opacity:0},{transform:'none',opacity:1,offset:.25},{transform:'none',opacity:1,offset:.7},{transform:'scale(.7)',opacity:0}],{duration:2400,easing:'ease-out'}).onfinish=()=>{e.remove();this.fl--}}
 duerme(){if(this.due||this.fuera)return;this.limpia();this.due=true;this.pt={};const{W,H}=this;this.pz(W*.5,H*.56,1.1,1.6);S().calla();this.zi.className='bost';S().bosteza();this.en(2000,()=>this.di('noches'));
  this.en(3800,()=>{clearTimeout(this.th);this.zi.className='dorm';this.r.classList.add('due');if(this.o.tarde)this.equis()});this.en(16500,()=>{this.jar.mira(false);this.r.classList.add('fin');S().cierra();S().vela(false)})}
 quita(){if(this.fuera)return;this.fuera=true;this.T.concat(this.E).forEach(clearTimeout);clearTimeout(this.th);this.sx();document.removeEventListener('visibilitychange',this.vis);removeEventListener('pagehide',this.pag);this.jar.quita();this.r.remove();S().cierra();S().vela(false)}
}
Ensena.palabras=palabras;Ensena.COSA=COSA;Ensena.svg=svg;window.Ensena=Ensena})();
