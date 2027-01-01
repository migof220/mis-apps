/* El jardín de Zuzú: dibujo propio, todo en SVG. Sirve para la pantalla de cada día y, a pantalla completa, para el videojuego.
   new Jardin(caja, {fecha:'AAAA-MM-DD', tipo:'sol'|'nubes'|'lluvia'|'nieve'|'noche', amigo:true})
   calma:true lo deja casi quieto (solo parpadea)
   .fiesta() celebra · .mira(true|false) se mueve o se para · .quita() lo desmonta
   Cada pieza que se mueve es una capa suelta: el móvil solo la desliza, no la vuelve a pintar. */
(function(){
const INK='#2a2140';
const azar=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);h^=h>>>16;return(h>>>0)/4294967296}};
const pos=(n,r,f)=>Array.from({length:n},(_,i)=>{const a=2*Math.PI*i/n-Math.PI/2;return f(50+r*Math.cos(a),46+r*Math.sin(a),a*180/Math.PI)}).join('');

/* ---- flores: cinco inventadas. Caja de 100 x 190, cabeza con centro en 50,46 ---- */
const L=`stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const FLOR={
 rueda:(a,b)=>pos(8,27,(x,y)=>`<circle cx="${x}" cy="${y}" r="15.500" fill="${a}" ${L}/>`)+`<circle cx="50" cy="46" r="20" fill="${b}" ${L}/><path d="M41 42h.1M50 38h.1M59 42h.1M45 51h.1M55 51h.1" stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity=".45"/>`,
 copa:(a,b)=>`<path d="M14 24Q22 30 32 12Q42 22 50 6Q58 22 68 12Q78 30 86 24Q92 84 50 86Q8 84 14 24Z" fill="${a}" ${L}/><path d="M32 40Q50 22 68 40Q70 84 50 86Q30 84 32 40Z" fill="${b}" ${L}/>`,
 pompon:(a,b)=>pos(12,31,(x,y)=>`<circle cx="${x}" cy="${y}" r="10" fill="${a}" ${L}/>`)+`<circle cx="50" cy="46" r="31" fill="${a}"/>`+pos(8,18,(x,y)=>`<circle cx="${x}" cy="${y}" r="8" fill="${b}" ${L}/>`)+`<circle cx="50" cy="46" r="17" fill="${b}"/><circle cx="50" cy="46" r="8" fill="#fff" ${L}/>`,
 molino:(a,b)=>Array.from({length:6},(_,i)=>`<path d="M50 46C36 30 40 6 58 5C72 14 64 34 50 46Z" fill="${i%2?b:a}" ${L} transform="rotate(${i*60} 50 46)"/>`).join('')+`<circle cx="50" cy="46" r="11" fill="#fff" ${L}/>`,
 panal:(a,b)=>Array.from({length:6},(_,i)=>`<path d="M50 20L35 29V46L50 54L65 46V29Z" fill="${i%2?b:a}" ${L} transform="rotate(${i*60} 50 46) translate(0 -12)"/>`).join('')+`<path d="M50 28L34 37V55L50 64L66 55V37Z" fill="#fff" ${L}/><path d="M50 36L42 41V51L50 56L58 51V41Z" fill="${a}"/>`
};
const flor=(k,a,b,hojas,gorro)=>`<svg viewBox="0 0 100 190" width="100%" height="100%"><path d="M50 84Q${hojas?56:44} 130 50 192" fill="none" stroke="${INK}" stroke-width="13"/><path d="M50 84Q${hojas?56:44} 130 50 192" fill="none" stroke="#1f8f4a" stroke-width="7.500"/><path d="M51 140Q80 104 94 118Q92 144 51 148Z" fill="#54c96b" ${L}/><path d="M49 156Q20 122 6 136Q8 160 49 164Z" fill="#54c96b" ${L}/>${FLOR[k](a,b)}${gorro?`<path d="M20 20Q26 2 42 6Q52 -6 64 5Q80 4 82 20Q74 28 66 21Q58 30 50 21Q40 30 34 21Q26 28 20 20Z" fill="#fff" ${L}/>`:''}</svg>`;

/* ---- Zuzú: la misma de siempre, con párpados, boca y cara de fiesta ---- */
const ZUZU=`<svg viewBox="0 0 200 180" width="100%" height="100%" role="img" aria-label="Zuzú, la abejita">
<defs><clipPath id="zzc"><ellipse cx="100" cy="104" rx="62" ry="58"/></clipPath></defs>
<g fill="#fff" stroke="#1b1d21" stroke-width="5"><g class="ala ai"><ellipse cx="34" cy="76" rx="33" ry="22" transform="rotate(28 34 76)"/></g><g class="ala ad"><ellipse cx="166" cy="76" rx="33" ry="22" transform="rotate(-28 166 76)"/></g></g>
<g fill="none" stroke="#1b1d21" stroke-width="6" stroke-linecap="round"><path d="M82 50Q78 28 62 24M118 50Q122 28 138 24"/></g>
<g fill="#ffd02b" stroke="#1b1d21" stroke-width="5"><circle cx="59" cy="22" r="9"/><circle cx="141" cy="22" r="9"/></g>
<g fill="#1b1d21"><ellipse cx="80" cy="164" rx="12" ry="9"/><ellipse cx="120" cy="164" rx="12" ry="9"/></g>
<ellipse cx="100" cy="104" rx="62" ry="58" fill="#ffd02b"/>
<g clip-path="url(#zzc)" fill="none" stroke="#1b1d21" stroke-width="12"><path d="M30 129Q100 151 170 129M30 151Q100 173 170 151"/></g>
<ellipse cx="100" cy="104" rx="62" ry="58" fill="none" stroke="#1b1d21" stroke-width="5"/>
<g fill="#ff8a5c"><path d="M48 104l8-5 8 5v9l-8 5-8-5ZM136 104l8-5 8 5v9l-8 5-8-5Z"/></g>
<g class="ojos"><g fill="#fff" stroke="#1b1d21" stroke-width="4"><circle cx="76" cy="86" r="21"/><circle cx="124" cy="86" r="21"/></g><g fill="#1b1d21"><circle cx="79" cy="88" r="14"/><circle cx="121" cy="88" r="14"/></g><g fill="#fff"><circle cx="84" cy="82" r="5.500"/><circle cx="126" cy="82" r="5.500"/><circle cx="75" cy="94" r="2.800"/><circle cx="117" cy="94" r="2.800"/></g></g>
<path class="risa" d="M60 92Q76 68 92 92M108 92Q124 68 140 92" fill="none" stroke="#1b1d21" stroke-width="7" stroke-linecap="round"/>
<path class="boca" d="M87 112Q100 127 113 112" fill="none" stroke="#1b1d21" stroke-width="5" stroke-linecap="round"/>
<g class="bocaza"><path d="M82 108H118Q117 134 100 134Q83 134 82 108Z" fill="#8c2038" stroke="#1b1d21" stroke-width="4" stroke-linejoin="round"/><path d="M90 129Q100 119 110 129Q106 133 100 133Q94 133 90 129Z" fill="#ff7d8f"/></g>
</svg>`;

const PERRO=`<svg viewBox="0 0 190 142" width="100%" height="100%" role="img" aria-label="El perro robot"><path d="M32 66 L16 40" stroke="#1b1d21" stroke-width="5" stroke-linecap="round"/><circle cx="15" cy="37" r="7" fill="#fff"/><g fill="#d9a800"><rect x="46" y="92" width="15" height="30" rx="5"/><rect x="104" y="92" width="15" height="30" rx="5"/></g><rect x="28" y="58" width="100" height="44" rx="12" fill="#ffd02b"/><rect x="46" y="68" width="42" height="24" rx="6" fill="#1b1d21"/><path d="M53 80 h7 l4 -6 l6 12 l4 -6 h7" fill="none" stroke="#2ecc71" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><g fill="#ffd02b"><rect x="32" y="96" width="17" height="34" rx="5"/><rect x="90" y="96" width="17" height="34" rx="5"/></g><g fill="#1b1d21"><circle cx="40.500" cy="102" r="5"/><circle cx="98.500" cy="102" r="5"/><rect x="28" y="128" width="27" height="14" rx="5"/><rect x="86" y="128" width="27" height="14" rx="5"/><rect x="58" y="120" width="12" height="8" rx="3"/><rect x="116" y="120" width="12" height="8" rx="3"/><rect x="114" y="52" width="14" height="16" rx="4"/></g><g fill="#1b1d21"><rect x="97" y="24" width="10" height="26" rx="4"/><rect x="179" y="24" width="10" height="26" rx="4"/></g><rect x="104" y="12" width="78" height="52" rx="14" fill="#ffd02b"/><rect x="113" y="21" width="60" height="34" rx="9" fill="#1b1d21"/><rect x="124" y="29" width="9" height="12" rx="4" fill="#fff"/><rect x="153" y="29" width="9" height="12" rx="4" fill="#fff"/><path d="M136 45 q7 6 14 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;

/* ---- cielos ---- */
const PAL={
 sol:{c:'#4fc3ff',c2:'#8adcff',m:['#a5e65c','#6fd156','#35b558']},
 nubes:{c:'#74cdf5',c2:'#b4e8fb',m:['#b6e35a','#7ccf52','#3fb257']},
 lluvia:{c:'#6fa8dc',c2:'#9cc6ea',m:['#86cf6a','#55b868','#2c9a5c']},
 nieve:{c:'#8fd3ff',c2:'#c9ecff',m:['#e3f4ff','#f3faff','#ffffff']},
 noche:{c:'#2b2f86',c2:'#3d43a6',m:['#2f7f86','#23696f','#1a5358']}};
const nube=(c,o)=>`<svg viewBox="0 0 120 60" width="100%" height="100%"><path d="M22 54Q4 54 4 39Q4 26 18 25Q22 8 42 10Q54 -2 70 8Q90 4 94 24Q116 24 116 40Q116 54 98 54Z" fill="${c}" opacity="${o}"/></svg>`;
const SOL=`<svg viewBox="0 0 120 120" width="100%" height="100%">${Array.from({length:10},(_,i)=>`<path d="M53 24L60 4L67 24Z" fill="#ffb300" stroke="#ffb300" stroke-width="5" stroke-linejoin="round" transform="rotate(${i*36} 60 60)"/>`).join('')}<circle cx="60" cy="60" r="32" fill="#ffe03a"/></svg>`;
const LUNA=`<svg viewBox="0 0 100 100" width="100%" height="100%"><circle cx="50" cy="50" r="40" fill="#fff3b8"/><g fill="#f3df8d"><circle cx="38" cy="38" r="8"/><circle cx="64" cy="58" r="11"/><circle cx="42" cy="68" r="5"/></g></svg>`;
const ARCO=`<svg viewBox="0 0 200 105" width="100%" height="100%" fill="none" stroke-width="9">${['#ff5d5d','#ffa53a','#ffe03a','#58d36b','#4aa8ff','#9a6bff'].map((c,i)=>`<path d="M${8+i*9} 105A${92-i*9} ${92-i*9} 0 0 1 ${192-i*9} 105" stroke="${c}"/>`).join('')}</svg>`;

const CSS=`.jz{position:relative;overflow:hidden;contain:strict;width:100%;height:100%}.jz>*{position:absolute}.jz svg{display:block;overflow:visible}
.jz .fondo{left:0;top:0;right:0;bottom:0}.jz .fl{transform-origin:50% 100%}.jz .vai{width:100%;height:100%;transform-origin:50% 100%;animation:jvai 4s ease-in-out infinite alternate}
@keyframes jvai{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}
.jz .nb{animation:jnb 26s ease-in-out infinite alternate}@keyframes jnb{to{transform:translateX(46px)}}
.jz .gira{animation:jgi 60s linear infinite}@keyframes jgi{to{transform:rotate(360deg)}}
.jz .est{animation:jes 2.6s ease-in-out infinite alternate}@keyframes jes{to{opacity:.25}}
.jz .luz{animation:jlu 5s ease-in-out infinite alternate}@keyframes jlu{from{transform:translate(-9px,5px);opacity:.3}to{transform:translate(10px,-9px);opacity:1}}
.jz .cae{left:-10%;width:120%;top:-100%;height:200%;will-change:transform}@keyframes jcae{to{transform:translateY(50%)}}
.jz .zz{left:0;top:0;will-change:transform;z-index:3}.jz .zz>div{width:100%;height:100%}
.jz .ala{animation:jal .13s linear infinite alternate}.jz .ai{transform-origin:62px 90px}.jz .ad{transform-origin:138px 90px}@keyframes jal{from{transform:scaleY(1)}to{transform:scaleY(.62)}}
.jz .ojos{transform-origin:100px 88px;animation:jpa 4.6s linear infinite}@keyframes jpa{0%,93%,100%{transform:none}96%{transform:scaleY(.08)}}
.jz .risa,.jz .bocaza{display:none}.jz .feliz .risa,.jz .feliz .bocaza{display:inline}.jz .feliz .ojos,.jz .feliz .boca{display:none}
.jz .conf{z-index:4;width:14px;height:14px}.jz.quieto *{animation-play-state:paused!important}.jz.quieto.calma .ojos{animation-play-state:running!important}
@media(prefers-reduced-motion:reduce){.jz *{animation:none!important}}`;

const COL=[['#ff5d8f','#ffd02b'],['#ff8a2b','#ffe36b'],['#a35bff','#ffc2f0'],['#ff4b4b','#ffb3a7'],['#ffffff','#ffc21a'],['#2f8bff','#bfe3ff'],['#ff6fd0','#fff08a']];

class Jardin{
 constructor(el,o={}){this.el=el;this.o=o;this.quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(!document.getElementById('jzcss')){const s=document.createElement('style');s.id='jzcss';s.textContent=CSS;document.head.append(s)}
  this.pinta();
  this.ro=new ResizeObserver(()=>{if(Math.abs(el.clientWidth-this.W)>2||Math.abs(el.clientHeight-this.H)>2)this.pinta()});this.ro.observe(el);
  this.vis=()=>this.estado();document.addEventListener('visibilitychange',this.vis);
  /* sin tocar la pantalla un rato, se para solo; al tocar, sigue */
  this.toca=()=>{clearTimeout(this.tt);this.dorm=false;this.estado();this.tt=setTimeout(()=>{this.dorm=true;this.estado()},60000)};
  addEventListener('pointerdown',this.toca,{passive:true});this.toca()}
 static tipo(fecha,hora){const m=+fecha.slice(5,7),r=azar('t'+fecha)();const inv=m===12||m<3,d=m<4||m>9;
  if(hora>=(d?18:21)||hora<6)return'noche';
  return inv?(r<.4?'nieve':r<.6?'lluvia':r<.8?'nubes':'sol'):(r<.45?'sol':r<.75?'nubes':'lluvia')}
 cambia(o){Object.assign(this.o,o);this.pinta();this.estado()}
 pinta(){const{el}=this,W=this.W=el.clientWidth,H=this.H=el.clientHeight;if(!W||!H)return;
  const r=azar(this.o.fecha),t=this.o.tipo,p=PAL[t],n=t==='nieve',k=t==='noche';
  const u=Math.min(H/200,W/300),q=(x,y,w,h,html,c='',s='')=>`<div class="${c}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${s}">${html}</div>`;
  const a=r()*30,b=r()*24,hy=H*.5;
  let h=`<div class="fondo"><svg width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${p.c}"/><ellipse cx="${W*.5}" cy="${H*.62}" rx="${W*.75}" ry="${H*.36}" fill="${p.c2}"/>`
   +`<path d="M0 ${hy+16-b}Q${W*.2} ${hy-34*u-a} ${W*.48} ${hy+14}T${W} ${hy-10+b}V${H}H0Z" fill="${p.m[0]}"/><path d="M0 ${hy+44}Q${W*.3} ${hy+6+a} ${W*.6} ${hy+40}T${W} ${hy+22}V${H}H0Z" fill="${p.m[1]}"/><path d="M0 ${H*.84}Q${W*.25} ${H*.72} ${W*.55} ${H*.83}T${W} ${H*.77}V${H}H0Z" fill="${p.m[2]}"/></svg></div>`;
  const izq=r()<.5,sx=izq?W*.12:W*.7;
  if(t==='sol')h+=q(sx,H*.02,84*u,84*u,SOL,'gira');
  if(k){h+=q(sx,H*.06,60*u,60*u,LUNA);for(let i=0;i<16;i++){const e=(5+r()*6)*u;h+=q(r()*W,r()*H*.5,e,e,`<svg viewBox="0 0 20 20" width="100%" height="100%"><path d="M10 0L12.500 7.500L20 10L12.500 12.500L10 20L7.500 12.500L0 10L7.500 7.500Z" fill="#fff6c9"/></svg>`,'est',`animation-delay:-${r()*5}s`)}}
  if(t==='lluvia')h+=q(W*.5-120*u,H*.06,240*u,126*u,ARCO,'','z-index:0;opacity:.8');
  if(!k)for(let i=0;i<(t==='sol'?2:3);i++){const w=(64+r()*40)*u;h+=q((t==='sol'?W*(izq?.5:.03)+i*W*.26:W*(.02+i*.36))+r()*20,H*(.03+r()*.16),w,w/2,nube(t==='lluvia'?'#e6f0fa':'#fff',1),'nb',`animation-delay:-${r()*26}s`)}
  /* flores: muy grandes, cada día otras */
  const fw=112*u,fh=fw*1.9,N=Math.max(3,Math.min(9,Math.round(W/(fw*.9)))),ks=Object.keys(FLOR).map(x=>[r(),x]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]),cs=COL.map(x=>[r(),x]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
  this.f=[];this.an=[];
  for(let i=0;i<N;i++){const x=W*(i+.5)/N+(r()-.5)*10,y0=H*(i%2?.44:.3)+r()*H*.07,y=y0+fh<H-8?H-fh*(i%2?.8:.97):y0;this.f.push([x,y+fw*.46]);const[c1,c2]=cs[i%cs.length];
   h+=q(x-fw/2,y,fw,fh,`<div class="vai" style="animation-delay:-${r()*8}s">${flor(ks[i%ks.length],c1,c2,r()<.5,n)}</div>`,'fl',k?'filter:brightness(.82)':'')}
  if(k)for(let i=0;i<7;i++)h+=q(r()*W,H*(.45+r()*.45),7*u,7*u,'<svg viewBox="0 0 10 10" width="100%" height="100%"><circle cx="5" cy="5" r="5" fill="#fff27a"/></svg>','luz',`z-index:2;animation-delay:-${r()*9}s`);
  if(t==='lluvia'||n){const capa=(m,s,z,d)=>{let g='';for(let i=0;i<m;i++){const x=r()*W*1.2,y=r()*H;for(const e of[0,H])g+=n?`<circle cx="${x}" cy="${y+e}" r="${s}" fill="#fff"/>`:`<path d="M${x} ${y+e}v${s*4}" stroke="#eaf6ff" stroke-width="${s}" stroke-linecap="round" opacity=".85"/>`}
    return`<div class="cae" style="z-index:${z};animation:jcae ${d}s linear infinite"><svg width="${W*1.2}" height="${H*2}">${g}</svg></div>`};
   h+=n?capa(16,2.4*u,1,11)+capa(12,4*u,2,7):capa(16,2.4,1,1.5)+capa(10,3,2,1.1)}
  if(this.o.amigo){const e=112*u;h+=q(W*.5-e/2,H-e*.79,e,e*.75,PERRO,'','z-index:2')}
  const z=this.z=86*u;h+=`<div class="zz" style="width:${z}px;height:${z*.9}px"><div>${ZUZU}</div></div>`;
  el.innerHTML=`<div class="jz">${h}</div>`;this.j=el.firstChild;this.zz=this.j.querySelector('.zz');this.vuela(r)}
 vuela(r){const z=this.z,P=this.f.map(([x,y])=>[Math.max(3,Math.min(this.W-z-3,x-z/2)),Math.max(2,y-z*.98)]),n=P.length,o=[0];
  while(o.length<n){const l=o[o.length-1],q=[...P.keys()].filter(i=>!o.includes(i));q.sort((a,b)=>Math.abs(b-l)-Math.abs(a-l));o.push(q[Math.floor(r()*Math.min(2,q.length))])}
  const T=(x,y,g=0,s=1)=>({transform:`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${g}deg) scale(${s})`});
  this.zz.style.transform=T(...P[o[0]]).transform;if(this.quieto)return;
  const dur=n*3800,K=[],fl=[...this.j.querySelectorAll('.fl')];
  o.forEach((i,c)=>{const[x,y]=P[i],[x2,y2]=P[o[(c+1)%n]],b=c/n,g=x2>x?13:-13,s=(k,f)=>K.push({...k,offset:b+f/n,easing:'ease-in-out'});
   s(T(x,y),0);s(T(x,y-5,-3),.16);s(T(x,y+1,3),.32);s(T(x,y-5),.48);s(T(x,y),.6);s(T((x+x2)/2,Math.max(0,Math.min(y,y2)-16),g),.8);
   const e=f=>Math.min(1,b+f/n),nada={transform:'none'};
   this.an.push(fl[i].animate([{...nada,offset:0},...(b?[{...nada,offset:b}]:[]),{transform:'scale(1.07,.93)',offset:e(.05)},{transform:'scale(.97,1.04)',offset:e(.12)},{...nada,offset:e(.2)},{...nada,offset:1}],{duration:dur,iterations:Infinity}))});
  K.push({...T(...P[o[0]]),offset:1});this.an.push(this.zz.animate(K,{duration:dur,iterations:Infinity}));this.estado()}
 estado(){const on=!document.hidden&&!this.off&&!this.dorm;if(!this.j)return;
  const c=!!this.o.calma;this.j.classList.toggle('quieto',!on||c);this.j.classList.toggle('calma',on&&c);this.an=this.an.filter(a=>a.playState!=='finished');this.an.forEach(a=>on&&!c?a.play():a.pause())}
 mira(si){this.off=!si;this.estado()}
 fiesta(){const d=this.zz.firstChild,j=this.j;clearTimeout(this.ft);d.classList.add('feliz');this.ft=setTimeout(()=>d.classList.remove('feliz'),2600);if(this.quieto||this.o.calma)return;
  const u=this.z/86,an=(e,k,o)=>{const a=e.animate(k,o);this.an.push(a);return a};
  an(d,[{transform:'none'},{transform:`translateY(${-6*u}px) scale(1.18,.9)`,offset:.08},{transform:`translateY(${-20*u}px) scale(1.25) rotate(180deg)`,offset:.28},{transform:'scale(1.3) rotate(360deg)',offset:.46},{transform:`translateY(${-12*u}px) scale(1.25) rotate(350deg)`,offset:.6},{transform:'scale(1.25) rotate(370deg)',offset:.74},{transform:`translateY(${-10*u}px) scale(1.2) rotate(355deg)`,offset:.86},{transform:'rotate(360deg)'}],{duration:2600,easing:'ease-in-out'});
  j.querySelectorAll('.fl .vai').forEach((e,i)=>an(e,[{transform:'scale(1)'},{transform:'scale(1.1,.86)'},{transform:'scale(.94,1.08)'},{transform:'scale(1.05,.95)'},{transform:'scale(1)'}],{duration:700,delay:i*110,iterations:2}));
  const a=this.zz.getBoundingClientRect(),b=j.getBoundingClientRect(),e=b.width/this.W||1,x=(a.left-b.left+a.width/2)/e,y=(a.top-b.top+a.height/2)/e;
  for(let i=0;i<20;i++){const c=document.createElement('div');c.className='conf';c.style.cssText=`left:${x}px;top:${y}px`;
   c.innerHTML=`<svg viewBox="0 0 20 20" width="100%" height="100%"><path d="${i%3?'M10 0L19 5V15L10 20L1 15V5Z':'M10 18C-4 8 3 -1 10 5C17 -1 24 8 10 18Z'}" fill="${['#ff5d8f','#ffd02b','#6b3fd4','#58d36b','#ff8a2b','#4aa8ff'][i%6]}" stroke="#fff" stroke-width="1.500"/></svg>`;
   const g=i/20*6.283,d2=(60+Math.random()*80)*u;j.append(c);
   an(c,[{transform:'translate(-50%,-50%) scale(.2)',opacity:1},{transform:`translate(${Math.cos(g)*d2}px,${Math.sin(g)*d2*.7-20}px) scale(1.2) rotate(140deg)`,opacity:.5,offset:.5,easing:'ease-in'},{transform:`translate(${Math.cos(g)*d2*1.2}px,${Math.sin(g)*d2*.7+90}px) scale(.8) rotate(320deg)`,opacity:0}],{duration:1500+Math.random()*700,easing:'ease-out'}).onfinish=()=>c.remove()}}
 quita(){this.ro.disconnect();document.removeEventListener('visibilitychange',this.vis);removeEventListener('pointerdown',this.toca);clearTimeout(this.tt);this.el.innerHTML=''}
}
Jardin.cielo=t=>PAL[t].c;Jardin.ZUZU=ZUZU;Jardin.FLOR=FLOR;Jardin.COL=COL;window.Jardin=Jardin;
})();
