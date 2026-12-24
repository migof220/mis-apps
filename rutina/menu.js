/* Menú de Miguel y Katty: lo descarga la tarea programada «Menú». Aquí no hay datos personales: las metas se pasan al ejecutarlo.
   node menu.js dia AAAA-MM-DD META [KMETA]       merienda-cena de ese día y comida del siguiente
   node menu.js compra DESDE HASTA META [KMETA]   menú y compra de esos días */
const F={merluza:[80,17],patata:[77,2],verdura:[28,1.2],aceite:[884,0],contramuslo_pollo:[125,19.5],pechuga_pollo:[110,23],arroz:[355,7],huevo:[143,12.6],pan_integral:[245,9],ternera:[125,21.5],gambas:[85,19],dorada_limpia:[120,19.5],salmon:[205,20],lentejas_secas:[330,24],pollo_picado:[120,21],sepia:[79,16],lubina_limpia:[110,19],garbanzos_escurridos:[125,7.5],atun_natural:[110,25],pavo:[105,23],alubias_escurridas:[100,7],bacalao_desalado:[80,18],tomate_triturado:[35,1.5],alioli_ligero:[300,3],pasta:[355,13],solomillo_cerdo:[115,21],lomo_cerdo:[130,22],ternera_picada_magra:[135,21],calamares:[85,16],atun_fresco:[130,24],pulpo_cocido:[100,18],fiambre_pavo:[105,20],tomate:[20,.9],skyr:[63,11],avena:[370,13],queso_fresco:[120,12],jamon_cocido:[110,19],pavo_picado:[120,21],caldo:[5,.5],fideos:[355,12],mayonesa_ligera:[300,3],chorizo:[420,22],panceta:[480,11]};
const P={
garb_atun:['Ensalada de garbanzos y atún',{atun_natural:110,verdura:200,aceite:10,pan_integral:40},'garbanzos_escurridos',240],
campera:['Ensalada campera con pavo',{pavo:100,huevo:55,verdura:200,aceite:12},'patata',350],
arroz_pollo:['Arroz con pollo',{pechuga_pollo:160,verdura:200,aceite:10},'arroz',80],
pavo_tom:['Pavo con tomate y arroz',{pavo:180,tomate_triturado:120,verdura:150,aceite:10},'arroz',75],
merluza:['Merluza a la plancha con patata y pimientos',{merluza:250,verdura:250,aceite:12},'patata',350],
ajillo:['Pollo al ajillo con arroz y calabacín',{contramuslo_pollo:200,verdura:200,aceite:10},'arroz',70],
tortilla:['Tortilla de calabacín con ensalada de tomate y pan',{huevo:220,verdura:300,aceite:8},'pan_integral',100],
ternera:['Ternera con pimientos y arroz',{ternera:190,verdura:250,aceite:10},'arroz',70],
gambas:['Gambas al ajillo con champiñones y pan',{gambas:250,verdura:250,aceite:12},'pan_integral',100],
dorada:['Dorada con patata y verduras asadas',{dorada_limpia:200,verdura:250,aceite:10},'patata',350],
salmon:['Salmón a la plancha con patata y calabacín',{salmon:160,verdura:250,aceite:5},'patata',300],
lentejas:['Lentejas con pollo',{pechuga_pollo:130,patata:80,verdura:200,aceite:10},'lentejas_secas',80],
revuelto:['Revuelto de gambas y champiñones con pan',{huevo:110,gambas:150,verdura:250,aceite:8},'pan_integral',90],
albondigas:['Albóndigas de pollo con tomate y arroz',{pollo_picado:190,tomate_triturado:150,verdura:150,aceite:8},'arroz',65],
sepia:['Sepia a la plancha con alioli ligero, patata y pimientos',{sepia:280,verdura:250,aceite:5,alioli_ligero:40},'patata',300],
lubina:['Lubina al horno con patata y verduras',{lubina_limpia:220,verdura:250,aceite:10},'patata',350],
pasta:['Ensalada de pasta con pavo y verduras',{pavo:130,verdura:200,aceite:10},'pasta',80],
bacalao_tom:['Bacalao con tomate y patata',{bacalao_desalado:220,tomate_triturado:150,verdura:150,aceite:12},'patata',330],
pollo_pim:['Pollo con pimientos y arroz',{pechuga_pollo:190,verdura:250,aceite:10},'arroz',75],
chili:['Ternera picada con alubias, tomate y arroz',{ternera_picada_magra:130,alubias_escurridas:120,tomate_triturado:150,verdura:150,aceite:6},'arroz',50],
solomillo:['Solomillo de cerdo al ajillo con patata y calabacín',{solomillo_cerdo:190,verdura:250,aceite:10},'patata',350],
calamares:['Calamares a la plancha con patata y pimientos',{calamares:270,verdura:250,aceite:12},'patata',350],
arroz_marinero:['Arroz marinero con gambas y calamares',{gambas:130,calamares:120,verdura:200,aceite:10},'arroz',85],
salmon_horno:['Salmón al horno con patata, calabacín y zanahoria',{salmon:160,verdura:250,aceite:5},'patata',300],
lent_atun:['Ensalada de lentejas con atún y huevo',{atun_natural:80,huevo:55,verdura:200,aceite:8},'lentejas_secas',80],
atun_enc:['Atún encebollado con patata',{atun_fresco:190,verdura:250,aceite:10},'patata',330],
pollo_champ:['Pollo con champiñones y arroz',{pechuga_pollo:190,verdura:250,aceite:10},'arroz',75],
berenjenas:['Berenjenas rellenas de ternera con arroz',{ternera_picada_magra:170,tomate_triturado:100,verdura:250,aceite:6},'arroz',60],
lomo_pisto:['Lomo de cerdo a la plancha con pisto y patata',{lomo_cerdo:180,tomate_triturado:80,verdura:250,aceite:10},'patata',320],
pulpo:['Pulpo a la gallega con patata y pimientos',{pulpo_cocido:220,verdura:200,aceite:12},'patata',350],
garb_bac:['Garbanzos con bacalao y pimiento',{bacalao_desalado:180,verdura:200,aceite:12},'garbanzos_escurridos',280],
alubias:['Alubias blancas con bacalao',{bacalao_desalado:180,verdura:200,aceite:12,pan_integral:30},'alubias_escurridas',300],
garb_pollo:['Garbanzos guisados con pollo y verduras',{pechuga_pollo:130,verdura:200,aceite:10},'garbanzos_escurridos',290],
alub_pollo:['Alubias guisadas con pollo y verduras',{pechuga_pollo:140,verdura:200,aceite:10},'alubias_escurridas',330],
bolonesa:['Pasta con boloñesa de pavo',{pavo_picado:150,tomate_triturado:150,verdura:150,aceite:8},'pasta',80],
merluza_horno:['Merluza al horno con patata, cebolla y tomate',{merluza:250,verdura:250,aceite:12},'patata',350],
pollo_asado:['Pollo asado con patata, zanahoria y cebolla',{contramuslo_pollo:200,verdura:250,aceite:8},'patata',330],
guiso_ternera:['Guiso de ternera con patata y zanahoria',{ternera:190,verdura:250,aceite:10},'patata',330],
sopa_pollo:['Sopa de pollo con fideos, verduras y huevo',{pechuga_pollo:160,huevo:55,caldo:400,verdura:200,aceite:8},'fideos',75],
cocido:['Cocido ligero de garbanzos con pollo y ternera',{contramuslo_pollo:80,ternera:80,patata:100,caldo:350,verdura:200,aceite:5},'garbanzos_escurridos',220],
cocido_completo:['Cocido completo con morcillo, pollo, chorizo y panceta',{ternera:100,contramuslo_pollo:70,chorizo:35,panceta:20,patata:100,fideos:25,caldo:350,verdura:150},'garbanzos_escurridos',200],
marmitako:['Marmitako de atún',{atun_fresco:180,tomate_triturado:80,caldo:250,verdura:200,aceite:10},'patata',350],
crema_pollo:['Crema caliente de calabacín y zanahoria con pollo y pan',{pechuga_pollo:190,patata:120,caldo:250,verdura:250,aceite:10},'pan_integral',90],
arroz_caldoso:['Arroz caldoso con gambas y sepia',{gambas:120,sepia:130,tomate_triturado:80,caldo:450,verdura:200,aceite:10},'arroz',80],
sopa_pescado:['Sopa de pescado y gambas con patata',{merluza:170,gambas:100,tomate_triturado:80,caldo:400,verdura:200,aceite:12},'patata',330],
arroz_frio:['Ensalada de arroz con atún y huevo',{atun_natural:100,huevo:55,verdura:200,aceite:10},'arroz',75],
alub_atun:['Ensalada de alubias con atún y huevo',{atun_natural:90,huevo:55,verdura:200,aceite:10},'alubias_escurridas',280],
gazpacho:['Gazpacho suave con pollo a la plancha y pan',{pechuga_pollo:190,verdura:300,aceite:12},'pan_integral',100],
salmorejo:['Salmorejo ligero con huevo y jamón cocido',{huevo:110,jamon_cocido:100,verdura:300,aceite:12},'pan_integral',100],
ensaladilla:['Ensaladilla rusa ligera con atún y huevo',{atun_natural:110,huevo:55,verdura:200,aceite:3,mayonesa_ligera:45},'patata',330],
pasta_atun:['Ensalada de pasta con atún y tomate',{atun_natural:130,verdura:200,aceite:10},'pasta',80],
tortilla_patata:['Tortilla de patata con cebolla, ensalada de tomate y pan',{huevo:220,patata:250,verdura:200,aceite:14},'pan_integral',80],
minestrone:['Minestrone con ternera y alubias',{ternera:170,tomate_triturado:80,caldo:350,verdura:200,aceite:8},'alubias_escurridas',250],
pavo_pasta:['Pasta con pavo y champiñones',{pavo:170,verdura:220,aceite:10},'pasta',80],
garb_pollo_frio:['Ensalada de garbanzos con pollo y pimiento',{pechuga_pollo:140,verdura:200,aceite:10},'garbanzos_escurridos',280]};
const LI=[['sopa_pollo','sopa_pollo','ajillo','tortilla','ternera'],['minestrone','minestrone','tortilla_patata','pavo_pasta','ensaladilla'],['garb_pollo','garb_pollo','albondigas','marmitako','pollo_asado'],['cocido','cocido','pollo_pim','chili','solomillo'],['lentejas','lentejas','pollo_champ','berenjenas','lomo_pisto'],['guiso_ternera','guiso_ternera','bolonesa','alubias','crema_pollo'],['alub_pollo','alub_pollo','arroz_pollo','garb_bac','pavo_tom']];
const LV=[['garb_atun','garb_atun','ajillo','tortilla','ternera'],['garb_pollo_frio','garb_pollo_frio','tortilla_patata','pavo_pasta','ensaladilla'],['campera','campera','albondigas','gazpacho','pollo_asado'],['pasta','pasta','pollo_pim','salmorejo','solomillo'],['lent_atun','lent_atun','pollo_champ','berenjenas','lomo_pisto'],['pasta_atun','pasta_atun','arroz_pollo','ensaladilla','pavo_tom'],['alub_atun','alub_atun','bolonesa','arroz_frio','chili']];
const FV=[['sepia','merluza'],['revuelto','salmon'],['arroz_marinero','dorada'],['gambas','pulpo'],['sepia','lubina'],['revuelto','atun_enc'],['calamares','merluza_horno'],['bacalao_tom','salmon_horno']],FI=[['gambas','cocido_completo'],...FV.slice(0,2),['arroz_caldoso','sopa_pescado'],...FV.slice(2,4),['merluza','cocido_completo'],...FV.slice(4)];
/* Avisos que la tarea tiene que contar cuando salga ese plato */
const NOTA={cocido_completo:'La ternera es morcillo (jarrete) y el pollo, contramuslo. Sin repollo ni otra col. El caldo de brik se completa con agua hasta cubrir. Primero la carne y la panceta en olla exprés, unos 45 minutos (sin olla exprés, unas 2 horas y media); luego la patata y la zanahoria, unos 20 minutos, y al final los garbanzos ya cocidos, 10 minutos. El chorizo se cuece aparte para que no engrase el caldo. Con el caldo colado se hacen los fideos: se come primero la sopa y después lo demás. Decir por la mañana que hay que empezar unas dos horas antes de comer.'};
const Q=[['Tostadas con pavo y tomate',{fiambre_pavo:80,tomate:100,aceite:6},'pan_integral'],['Tortilla francesa con pan y tomate',{huevo:110,tomate:100,aceite:5},'pan_integral'],['Skyr con avena y fruta',{skyr:250},'avena'],['Tostadas con atún y tomate',{atun_natural:80,tomate:100,aceite:6},'pan_integral'],['Tostadas con queso fresco y jamón cocido',{queso_fresco:80,jamon_cocido:50,tomate:80},'pan_integral'],0,['Skyr con avena y fruta',{skyr:250},'avena']];
const ms=d=>Date.parse(d+'T00:00:00Z')/864e5,INI=ms('2027-01-04'),dow=d=>(((ms(d)-INI)%7)+7)%7,iso=n=>new Date(n*864e5).toISOString().slice(0,10);
const ver=l=>{const m=+iso(l).slice(5,7);return m>=5&&m<=9};
const sem=d=>{const l=ms(d)-dow(d),v=ver(l);let n=0;while(l-7*(n+1)>=INI&&ver(l-7*(n+1))===v)n++;return{v,n}};
const [,,modo,a,b,c,e]=process.argv,meta0=Number(modo==='dia'?b:c),kat0=Number(modo==='dia'?c:e)||0;
if(!(meta0>0))throw Error('falta la meta');
const M=Math.min(3000,Math.max(1900,meta0)),K=kat0>0?Math.min(2800,Math.max(1500,kat0)):M*2/3;
const ES=[1.3,.9],BAT=[280+107+180,280+62];
const kp=(o,j)=>Object.entries(o).reduce((s,[x,g])=>s+F[x][j]*g/100,0),r5=v=>Math.round(v/5)*5;
const sum=(...l)=>{const t={};for(const o of l)for(const [k,v] of Object.entries(o))t[k]=(t[k]||0)+v;return t};
const mas=(d,n)=>new Date((ms(d)+n)*864e5).toISOString().slice(0,10);
function rac(id,p){const [n,fijo,g,base]=P[id],es=ES[p],hueco=(p?K:M)*.5,o={};
 for(const [x,v] of Object.entries(fijo))o[x]=x==='verdura'?v:x==='aceite'?Math.round(v*es):r5(v*es);
 const r=Math.max(base*.15,Math.min(base*1.8,(hueco-kp(o,0))/F[g][0]*100));o[g]=(o[g]||0)+r5(r);
 const q=hueco-kp(o,0);if(q>60)o.pan_integral=(o.pan_integral||0)+r5(Math.min(120,q/2.45));return o}
function comida(d){const w=dow(d),{v,n}=sem(d),A=v?LV:LI,B=v?FV:FI,id=w<5?A[n%A.length][w]:B[n%B.length][w-5],m=rac(id,0);return{plato:P[id][0],...(NOTA[id]?{nota:NOTA[id]}:{}),miguel_g:m,miguel_kcal:Math.round(kp(m,0)/10)*10,miguel_prot:Math.round(kp(m,1)),katty_g:rac(id,1)}}
function merienda(d){let q=Q[dow(d)];if(!q)return{libre:true};if(!sem(d).v)q=q[2]==='avena'?['Gachas calientes de avena con skyr y fruta',...q.slice(1)]:[q[0]+', con una taza de caldo caliente',{...q[1],caldo:250},q[2]];const f=p=>{const o={};for(const [x,v] of Object.entries(q[1]))o[x]=x==='huevo'?v:x==='aceite'?v:r5(v*(p?.8:1));o[q[2]]=r5(Math.max(20,((p?K:M)*.45-BAT[p]-kp(o,0))/F[q[2]][0]*100));return o};
 const m=f(0);return{plato:q[0],miguel_g:m,miguel_kcal:Math.round((kp(m,0)+BAT[0])/10)*10,miguel_prot:Math.round(kp(m,1)+45),katty_g:f(1)}}
if(modo==='dia'){const d1=mas(a,1),l=comida(d1),w=dow(a),dos=sum(l.miguel_g,l.katty_g);
 const cu=w===6?'cocinar esta tarde para lunes y martes':w===0?'ya hecha desde el domingo':w<4?'cocinar esta tarde':'cocinar mañana en el momento';
 console.log(JSON.stringify({fecha:a,temporada_manana:sem(d1).v?'verano':'invierno',meta:M,merienda_cena_hoy:merienda(a),comida_manana:{...l,cuando:cu,...(w===0?{}:{cocinar_en_total_g:w===6?sum(dos,dos):dos})},comida_pasado_manana:comida(mas(a,2)).plato},null,1))}
else{let T={},n=0;const N=[],AV=new Set();for(let d=a;d<=b;d=mas(d,1)){const l=comida(d),q=merienda(d);n++;if(l.nota)AV.add(l.plato+': la ternera es morcillo (jarrete); chorizo y panceta, frescos, en trozos pequeños');N.push([d,l.plato,q.libre?'Libre':q.plato]);T=sum(T,l.miguel_g,l.katty_g,q.miguel_g||{},q.katty_g||{})}
 for(const k in T)T[k]=Math.ceil(T[k]/50)*50;T.huevos_unidades=Math.ceil((T.huevo||0)/55);console.log(JSON.stringify({menu:N,...(AV.size?{avisos_compra:[...AV]}:{}),compra_total_g:T,para_cada_dia:{dias:n,batidos:2*n,platanos:n,otra_fruta:n,nueces_g:30*n}},null,1))}
