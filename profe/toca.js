/* «Toca a Zuzú»: el jardín a pantalla completa. Cada toque, Zuzú vuela al dedo, se abre una flor y suena una nota.
   new Toca(caja,{fecha,tipo,nombre,sale}) · .quita() lo desmonta. Con nombre, Zuzú saluda, anima y se despide; sin él (la tablet no lo tiene), no habla. Necesita jardin.js y sonido.js; nada más. A cualquier tamaño y en Chromium 76.
   Quien lo abre llama antes a Sonido.abre() dentro de un toque. sale() se llama al dejar pulsada la esquina 2 segundos o al ocultarse la página. */
(function(){'use strict';
const DURA=120000,ANIMA=25000,VIVAS=10,TOPE=14;
const CSS=`.tz{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;background:#1a5358}.tz,.tz *{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.tz>div{position:absolute;left:0;top:0;right:0;bottom:0}.tz>.salx{left:auto;bottom:auto;right:calc(10px + env(safe-area-inset-right));top:calc(10px + env(safe-area-inset-top))}.tz .cap{pointer-events:none}.tz .fz{position:absolute;will-change:transform,opacity}
.tz .cap .zz{transition:transform 1s cubic-bezier(.35,.05,.25,1)}.tz .cap .zz>div{transition:transform .5s ease-in-out}
.tz .noche{background:#0b0d1e;opacity:0;pointer-events:none;transition:opacity 12s linear}.tz.due .noche{opacity:.93}
.jz .bost .bocaza{display:inline;transform-origin:100px 108px;animation:tbo 2.6s ease-in-out forwards}.jz .bost .boca,.jz .bost .ojos,.jz .dorm .ojos{display:none}.jz .bost .risa,.jz .dorm .risa{display:inline;transform-origin:100px 84px;transform:scaleY(-1)}@keyframes tbo{0%{transform:scale(.3)}45%{transform:scale(1.15)}75%{transform:scale(1.1)}100%{transform:scale(.3)}}
.jz .dorm .ala{animation:none!important;transform:scaleY(.7)}
.salx{position:absolute;right:10px;top:10px;right:calc(10px + env(safe-area-inset-right));top:calc(10px + env(safe-area-inset-top));width:44px;height:44px;z-index:9;opacity:.6;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}.salx svg{display:block;width:44px;height:44px}.salx .ar{stroke-dasharray:120;stroke-dashoffset:120}.salx.on{opacity:1}.salx.on .ar{stroke-dashoffset:0;transition:stroke-dashoffset 2s linear}`;
function css(){if(!document.getElementById('tzcss')){const s=document.createElement('style');s.id='tzcss';s.textContent=CSS;document.head.append(s)}}
/* el botón de la esquina: solo sale si se deja pulsado 2 segundos sin moverse de él */
function esquina(caja,sale){css();const b=document.createElement('div');b.className='salx';b.setAttribute('role','button');b.setAttribute('aria-label','Salir: dejar pulsado 2 segundos');
 b.innerHTML='<svg viewBox="0 0 44 44" fill="none"><circle cx="22" cy="22" r="19" fill="#1b1d21" fill-opacity=".55"/><path d="M15.500 15.500l13 13M28.500 15.500l-13 13" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle class="ar" cx="22" cy="22" r="19" stroke="#fff" stroke-width="4" transform="rotate(-90 22 22)"/></svg>';
 quieta(b);let id=null,t;const fin=e=>{if(e&&e.pointerId!==id)return;id=null;clearTimeout(t);b.classList.remove('on')};
 b.addEventListener('pointerdown',e=>{e.stopPropagation();if(id!==null)fin();id=e.pointerId;b.classList.add('on');clearTimeout(t);t=setTimeout(()=>{fin();sale()},2000)});
 b.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const r=b.getBoundingClientRect();if(e.clientX<r.left-14||e.clientX>r.right+14||e.clientY<r.top-14||e.clientY>r.bottom+14)fin(e)});
 for(const k of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(k,fin);caja.append(b);return()=>clearTimeout(t)}
/* que los toques no muevan, amplíen, seleccionen ni abran nada */
function quieta(el){const no=e=>{if(e.cancelable)e.preventDefault()};for(const k of['touchstart','touchmove','touchend','gesturestart','gesturechange','contextmenu','selectstart','dblclick','dragstart'])el.addEventListener(k,no,{passive:false})}
/* el jardín de siempre, sin su Zuzú: aquí la mueve el dedo */
/* cada Zuzú con su propio recorte: dos con el mismo nombre se estropean en el motor viejo */
let nz=0;const zuzu=()=>window.Jardin.ZUZU.replace(/zzc/g,'zzc'+(++nz));
class Campo extends window.Jardin{vuela(){this.zz.innerHTML='';if(this.alPintar)this.alPintar()}}
class Toca{
 constructor(el,o){css();this.o=o;const r=this.r=document.createElement('div');r.className='tz';r.innerHTML='<div class="cam"></div><div class="jz cap" style="background:none"></div><div class="noche"></div>';el.append(r);quieta(r);
  this.cap=r.children[1];this.fl=[];this.T=[];this.pt={};this.q=0;
  this.zz=document.createElement('div');this.zz.className='zz';this.zz.innerHTML='<div>'+zuzu()+'</div>';this.cap.append(this.zz);
  this.jar=new Campo(r.children[0],{fecha:o.fecha,tipo:o.tipo});this.jar.alPintar=()=>this.mide();this.mide();this.va(this.W/2,this.H*.45);
  this.sx=esquina(r,()=>this.sale());
  r.addEventListener('pointerdown',e=>{this.pt[e.pointerId]=[e.clientX,e.clientY,performance.now()];this.toque(e.clientX,e.clientY)});
  r.addEventListener('pointermove',e=>{const p=this.pt[e.pointerId];if(!p)return;const d=Math.hypot(e.clientX-p[0],e.clientY-p[1]),t=performance.now();if(d>this.z*.55&&t-p[2]>170){this.pt[e.pointerId]=[e.clientX,e.clientY,t];this.toque(e.clientX,e.clientY)}});
  for(const k of['pointerup','pointercancel'])r.addEventListener(k,e=>{delete this.pt[e.pointerId]});
  this.vis=()=>{if(document.hidden)this.sale()};document.addEventListener('visibilitychange',this.vis);this.pag=()=>this.sale();addEventListener('pagehide',this.pag);
  window.Sonido.vela(true);this.ani=performance.now();this.en(700,()=>this.di('¡Hola, #!'));this.en(DURA,()=>this.duerme())}
 di(t){const n=this.o.nombre;if(n&&!this.fuera)window.Sonido.voz(t.replace('#',()=>n),.85,{no:()=>{}})}
 en(ms,f){this.T.push(setTimeout(f,ms))}
 sale(){if(this.fuera)return;const s=this.o.sale;this.quita();if(s)s()}
 mide(){const c=this.r.getBoundingClientRect();if(!c.width)return;const a=this.W;this.W=this.r.clientWidth;this.H=this.r.clientHeight;this.ex=c.width/this.W||1;this.x0=c.left;this.y0=c.top;this.z=Math.max(90,Math.min(190,Math.min(this.W,this.H)*.3));this.zz.style.width=this.z+'px';this.zz.style.height=this.z*.9+'px';if(a&&a!==this.W&&this.x!=null)this.va(this.x,this.y)}
 va(x,y){const z=this.z,X=Math.max(2,Math.min(this.W-z-2,x-z/2)),Y=Math.max(2,Math.min(this.H-z,y-z*.95)),g=this.X==null||Math.abs(X-this.X)<20?0:X>this.X?12:-12;this.x=x;this.y=y;this.X=X;this.Y=Y;
  this.zz.style.transform='translate('+X.toFixed(1)+'px,'+Y.toFixed(1)+'px)';const d=this.zz.firstChild;d.style.transform='rotate('+g+'deg)';clearTimeout(this.tg);this.tg=setTimeout(()=>{d.style.transform='none'},650)}
 toque(cx,cy){if(this.due||this.fuera)return;const x=(cx-this.x0)/this.ex,y=(cy-this.y0)/this.ex;this.va(x,y);window.Sonido.nota(x/this.W);this.flor(x,y);const t=performance.now();if(t-this.ani>ANIMA){this.ani=t;this.di('¡Muy bien, #!')}
  const d=this.zz.firstChild;d.classList.add('feliz');clearTimeout(this.tf);this.tf=setTimeout(()=>d.classList.remove('feliz'),1400)}
 flor(x,y){if(this.cap.childElementCount-1>=TOPE)return;const s=this.z*(.72+Math.random()*.3),F=window.Jardin.FLOR,k=Object.keys(F),c=window.Jardin.COL[this.q%window.Jardin.COL.length],e=document.createElement('div');e.className='fz';
  e.style.cssText='left:'+(x-s/2).toFixed(1)+'px;top:'+(y-s/2).toFixed(1)+'px;width:'+s+'px;height:'+s+'px';e.innerHTML='<svg viewBox="0 -4 100 100" width="100%" height="100%">'+F[k[this.q%k.length]](c[0],c[1])+'</svg>';this.q++;this.cap.insertBefore(e,this.zz);
  e.animate([{transform:'scale(.1) rotate(-40deg)',opacity:0},{transform:'scale(1.06) rotate(4deg)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:800,easing:'ease-out',fill:'both'});
  const f={e,t:setTimeout(()=>this.seva(f,1100),4200)};this.fl.push(f);if(this.fl.length>VIVAS)this.seva(this.fl[0],450)}
 seva(f,ms){const i=this.fl.indexOf(f);if(i<0)return;this.fl.splice(i,1);clearTimeout(f.t);f.e.animate([{transform:'none',opacity:1},{transform:'scale(.6)',opacity:0}],{duration:ms,easing:'ease-in',fill:'forwards'}).onfinish=()=>f.e.remove()}
 duerme(){this.due=true;const d=this.zz.firstChild;clearTimeout(this.tf);d.classList.remove('feliz');d.classList.add('bost');window.Sonido.calla();window.Sonido.bosteza();this.en(1700,()=>this.di('Buenas noches, #.'));
  this.en(2600,()=>{d.classList.remove('bost');d.classList.add('dorm');this.zz.style.transitionDuration='2.5s';this.va(this.W/2,this.H*.62)});this.en(3000,()=>this.r.classList.add('due'));
  this.en(15500,()=>{this.jar.mira(false);window.Sonido.cierra();window.Sonido.vela(false)})}
 quita(){if(this.fuera)return;this.fuera=true;this.T.forEach(clearTimeout);this.sx();clearTimeout(this.tf);clearTimeout(this.tg);this.fl.forEach(f=>clearTimeout(f.t));document.removeEventListener('visibilitychange',this.vis);removeEventListener('pagehide',this.pag);this.jar.quita();this.r.remove();window.Sonido.cierra();window.Sonido.vela(false)}
}
Toca.esquina=esquina;Toca.quieta=quieta;Toca.css=css;Toca.zuzu=zuzu;Toca.Campo=Campo;window.Toca=Toca})();
