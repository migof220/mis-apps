/* Los juegos y quién decide cuál toca. Sin nombres ni datos de nadie: eso está en la base de datos.
   {yo} es «mamá» o «papá», según quién abra la app. de/a: edad en meses. papa: sale los sábados. pie: hace falta que se ponga de pie agarrado. */
(function(){
const G=[
{id:'abeja',n:'La abeja escondida',tema:'buscar',de:9,a:18,nec:'Una abeja de peluche grande y tres trapos de colores.',pasos:['Pon los trapos en el suelo, a unos pasos de él.','Canta su canción y esconde la abeja mientras mira.','«¿Dónde está?». Que vaya gateando y tire del trapo.'],ap:'A buscar lo que no ve y a entender «¿dónde está?».',ojo:'Peluche sin piezas sueltas. Recoge los trapos al acabar.'},
{id:'mas',n:'Cosquillas, ¿más?',tema:'pedir',de:9,a:20,nec:'Nada.',pasos:['Hazle cosquillas tres segundos y para.','Pregunta «¿más?» juntando las manos y espera.','Si te mira, hace un ruido o te toca: «¡más!», y sigue.'],ap:'A pedir «más» con un gesto o un sonido.',ojo:'Si gira la cara o se queja, se acabó.'},
{id:'luz',n:'La luz',tema:'boton',de:9,a:20,nec:'El interruptor de una habitación.',pasos:['Cógelo en brazos y señala la luz: «la luz».','Deja que pulse él: «¡encendida!», «¡apagada!».','«¿Dónde está la luz?». Espera a que mire o señale.'],ap:'Que al pulsar pasa algo, y a señalar.',ojo:'Siempre en brazos y lejos de los enchufes.'},
{id:'vuelvo',n:'Ahora vuelvo',tema:'volver',de:9,a:20,nec:'Un sofá o una puerta abierta.',pasos:['Dile adiós con la mano: «{yo} ahora vuelve».','Escóndete dos segundos sin dejar de hablarle.','Sal: «¡aquí está {yo}!». Si se ríe, otra vez.'],ap:'Que te vas y siempre vuelves.',ojo:'Él, en un sitio seguro. Si se pone triste, sal enseguida.'},
{id:'toma',n:'Toma y dame',tema:'pedir',de:9,a:18,nec:'Una cuchara de madera y un vaso de plástico grande.',pasos:['Dale la cuchara: «toma».','Abre la mano: «¿me la das?», y espera.','Si te la da: «¡gracias!», y se la devuelves.'],ap:'A dar y pedir, y las palabras «toma» y «dame».',ojo:'Sentado mientras tenga la cuchara en la mano.'},
{id:'espejo',n:'Haz como yo',tema:'imitar',de:9,a:20,perro:1,nec:'Un espejo fijo en la pared.',pasos:['Sentaos los dos delante del espejo.','Haz un gesto y espera: adiós, palmas, lengua fuera.','Ahora copia tú todo lo que haga él.'],ap:'A imitar gestos, que es como empieza a hablar.',ojo:'Nada de espejos sueltos o de mano.'},
{id:'quieres',n:'¿Cuál quieres?',tema:'senalar',de:9,a:20,nec:'Dos juguetes suyos.',pasos:['Enséñale uno en cada mano, separados.','«¿Cuál quieres?». Cuenta hasta cinco por dentro.','Al que mire, toque o señale: dile su nombre y dáselo.'],ap:'A elegir y a señalar lo que quiere.',ojo:'Juguetes más grandes que un rollo de papel higiénico.'},
{id:'montana',n:'La montaña',tema:'mover',de:9,a:18,nec:'Dos o tres cojines firmes del sofá, en el suelo.',pasos:['Haz una montaña baja con los cojines.','Ponte al otro lado y llámalo: «¡ven con {yo}!».','Cuando llegue: «¡arriba!», abrazo y otra vez.'],ap:'A mover todo el cuerpo y a entender «ven».',ojo:'No te alejes: a un brazo de él. Recoge los cojines al acabar.'},
{id:'nariz',n:'El botón de la nariz',tema:'boton',de:9,a:20,nec:'Nada.',pasos:['Lleva su dedo a tu nariz: «¡piii!».','Quédate quieto hasta que lo haga él.','Cambia el sonido: la oreja hace «¡moc!».'],ap:'Que lo que hace tiene respuesta, y a esperar.',ojo:'Sonidos flojos, no al lado de su oído.'},
{id:'canta',n:'Canta y para',tema:'pedir',de:9,a:24,nec:'Su canción favorita.',pasos:['Cántasela con gestos, mirándolo.','Para de golpe en su parte favorita y espera.','A la primera señal suya, sigue cantando.'],ap:'A pedir que siga, con la voz o con las manos.',ojo:'Cantas tú, sin pantalla ni vídeo.'},
{id:'torre',n:'¡Pum!',tema:'boton',de:9,a:20,nec:'Cuatro vasos de plástico duro.',pasos:['Haz una torre despacio: «uno, otro, otro».','Di «¿preparado?» y espera.','Que la tire: «¡pum!». Y otra vez.'],ap:'Que él hace que pasen cosas, y a esperar un poco.',ojo:'Vasos enteros, sin grietas ni bordes que corten.'},
{id:'calcetin',n:'¿Y la mano?',tema:'buscar',de:9,a:18,nec:'Un calcetín limpio de adulto.',pasos:['Ponle el calcetín en la mano.','«¿Dónde está la mano?». Deja que tire.','«¡Aquí está la mano!», y le das un beso.'],ap:'Las palabras del cuerpo y a quitarse algo.',ojo:'El calcetín, de adulto. Guárdalo al acabar.'},
{id:'besos',n:'Un beso volando',tema:'imitar',de:10,a:20,nec:'Nada.',pasos:['Ponte enfrente y lánzale un beso con la mano.','Espera y ayúdale a llevarse la mano a la boca.','Cógelo en el aire: «¡un beso para {yo}!».'],ap:'Un gesto nuevo para decir «te quiero».',ojo:'Si no quiere, no pasa nada: se lo lanzas tú.'},
{id:'paseo',n:'De punta a punta',tema:'mover',de:10,a:16,pie:1,nec:'Un sofá que no se mueva y un juguete suyo.',pasos:['Pon el juguete en una punta del asiento.','Espera a que se agarre en la otra.','Que vaya a su ritmo. Si se sienta, también vale.'],ap:'A moverse de lado, cuando él quiera.',ojo:'No tires de sus manos. Nada duro alrededor.'},
{id:'diga',n:'¿Diga?',tema:'imitar',de:10,a:24,nec:'Tu mano.',pasos:['Haz de la mano un teléfono: «¿diga? ¿{yo}?».','Ponla en su oreja: «es para ti».','Espera su «respuesta» y contéstale.'],ap:'A hablar por turnos, aunque aún no sean palabras.',ojo:'Con la mano, no con un móvil ni un mando.'},
{id:'caja',n:'La caja',tema:'mover',de:10,a:24,nec:'Una caja de cartón grande, sin grapas ni cinta.',pasos:['Ábrela y deja que la mire por dentro.','«¡Dentro!» cuando entre, «¡fuera!» cuando salga.','Empújala despacio un poquito: «¡nos vamos!».'],ap:'Las palabras «dentro» y «fuera».',ojo:'Nunca la cierres. Que no muerda el cartón.'},
{id:'baila',n:'Baila y quieto',tema:'mover',de:10,a:30,nec:'Tu voz.',pasos:['Canta y baila con él, en brazos o en el suelo.','Para de golpe: «¡quieto!».','Espera un momento y sigue: «¡a bailar!».'],ap:'A escuchar y a parar contigo.',ojo:'Sin sacudirlo ni girar deprisa.'},
{id:'duerme',n:'A dormir, osito',tema:'imitar',de:11,a:24,nec:'Un peluche grande y un trapo.',pasos:['«El osito tiene sueño». Túmbalo.','Tápalo y di «chsss» con el dedo en la boca.','«¡Buenos días!». Que lo destape él.'],ap:'A cuidar, a imitar y a decir hola y adiós.',ojo:'El peluche y el trapo no van luego a su cuna.'},
{id:'cuento',n:'¿Dónde está el perro?',tema:'senalar',de:11,a:26,perro:1,nec:'Un cuento de cartón duro con dibujos.',pasos:['Siéntalo contigo y deja que pase las hojas.','Señala un dibujo y di su nombre.','«¿Dónde está el perro?». Espera a que toque.'],ap:'A señalar y a entender nombres.',ojo:'Cuento sin trozos sueltos ni mordidos.'},
{id:'animales',n:'¿Cómo hace?',tema:'palabras',de:12,a:26,perro:1,nec:'Dos o tres animales de peluche.',pasos:['Saca uno: «el perro, ¡guau!».','Espera a que haga un ruido y repíteselo.','Esconde otro en tu espalda: «¿quién viene?».'],ap:'Sus primeros sonidos con significado.',ojo:'Peluches grandes, con los ojos bien cosidos.'},
{id:'cuerpo',n:'¿Y la nariz?',tema:'palabras',de:12,a:28,nec:'Nada.',pasos:['Toca tu nariz: «nariz».','Toca la suya: «¿y tu nariz?».','Cuando la sepa, cambia: pies, barriga, pelo.'],ap:'Los nombres de su cuerpo.',ojo:'De una en una. Si se aburre, lo dejáis.'},
{id:'ayuda',n:'Ayúdame',tema:'palabras',de:12,a:30,nec:'Ropa limpia y un cesto.',pasos:['Dale una prenda: «al cesto».','Enséñale tú una vez.','Cada una: «¡gracias!». Al final, aplauso.'],ap:'A entender un encargo y a ayudar.',ojo:'Prendas sin cordones ni botones sueltos.'},
{id:'encuentra',n:'Encuentra a {yo}',tema:'volver',de:12,a:30,nec:'Una cortina o un sillón.',pasos:['Escóndete mientras te mira, con un pie fuera.','Llámalo sin parar: «¿dónde está {yo}?».','Cuando te encuentre: abrazo enorme.'],ap:'Que puede ir a buscarte y que siempre estás.',ojo:'Ratos muy cortos. Puertas cerradas a escaleras y cocina.'},
{id:'grande',n:'Grande y pequeño',tema:'palabras',de:15,a:30,nec:'Un zapato limpio tuyo y uno suyo.',pasos:['«¡Zapato grande!», con voz grave.','«¡Zapato pequeño!», con voz fina.','«¿De quién es este?». Que se lo lleve a su dueño.'],ap:'Las palabras «grande», «pequeño», «tuyo» y «mío».',ojo:'Zapatos sin cordones. Lavaos las manos después.'},
/* papá: sin preparar nada */
{id:'pillo',n:'¡Que te pillo!',tema:'mover',papa:1,de:9,a:30,nec:'Nada. Solo suelo libre.',pasos:['Ponte a gatear detrás de él: «¡que te pillo!».','Cuando lo pilles, cosquillas.','Ahora escapa tú y deja que te pille.'],ap:'A moverse y a jugar por turnos.',ojo:'Sin escaleras ni esquinas cerca. Si se pone de pie, a su ritmo.'},
{id:'tunel',n:'El túnel',tema:'mover',papa:1,de:9,a:20,nec:'Nada.',pasos:['Ponte a cuatro patas: eres un túnel.','«¡Que pase el tren!». Que cruce por debajo.','A veces el túnel se agacha un poco: «¡uy!».'],ap:'A moverse y las palabras «pasa» y «debajo».',ojo:'No apoyes nunca tu peso en él.'},
{id:'ronca',n:'Papá dormido',tema:'boton',papa:1,de:9,a:30,nec:'Nada.',pasos:['Túmbate en el suelo y ronca.','Cuando te toque: «¡buenos días!», con sorpresa.','Vuelve a dormirte y espera a que te despierte.'],ap:'Que él manda en el juego y a repetir.',ojo:'Sustos suaves. Si se asusta, sonríe y abrazo.'},
{id:'caballito',n:'El caballito',tema:'pedir',papa:1,de:9,a:26,nec:'Nada.',pasos:['Siéntalo en tus rodillas, mirándote.','Al paso, al trote… y para.','«¿Más?». Cuando te lo pida, a su manera, sigue.'],ap:'A pedir «más».',ojo:'Sujétalo por el cuerpo, con las dos manos. Suave.'},
{id:'eco',n:'El eco',tema:'imitar',papa:1,de:9,a:24,nec:'Nada.',pasos:['Espera a que haga un ruido.','Repítelo igual, con la misma cara.','Haz tú uno nuevo y espera a que te copie.'],ap:'A conversar: ahora tú, ahora yo.',ojo:'Gritos flojos y no al lado de su oído.'}
];
const dias=(a,b)=>Math.round((Date.UTC(...p(b))-Date.UTC(...p(a)))/864e5),p=d=>{const[y,m,x]=d.split('-').map(Number);return[y,m-1,x]};
const mas=(d,n)=>{const x=new Date(Date.UTC(...p(d))+n*864e5);return x.toISOString().slice(0,10)};
const sem=d=>(new Date(Date.UTC(...p(d))).getUTCDay()+6)%7; /* 0 = lunes */
const meses=(n,d)=>{const[a,b,c]=p(n),[x,y,z]=p(d);return(x-a)*12+y-b-(z<c?1:0)};
const ESPERA={si:6,ok:12,no:18};

/* el que toca un día, con lo jugado antes de ese día. Mismos datos, mismo juego: así los dos móviles ven lo mismo */
function toca(d,ant,datos){const papa=sem(d)===5,m=datos.nacio?meses(datos.nacio,d):10;
 const de=G.filter(g=>!!g.papa===papa&&(!g.pie||datos.pie));
 let c=de.filter(g=>m>=g.de&&m<=g.a);if(!c.length)c=de.filter(g=>m>=g.de);if(!c.length)c=de;
 const H=ant.filter(x=>{const g=por(x.juego);return g&&!!g.papa===papa}),ult={};H.forEach(x=>ult[x.juego]=x);
 const gana={};H.forEach(x=>{const t=por(x.juego).tema;gana[t]=(gana[t]||0)+(x.r==='si'?1:x.r==='no'?-1:0)});
 const ut=H.length?por(H[H.length-1].juego).tema:'',nuevos=c.filter(g=>!ult[g.id]),listo=c.filter(g=>ult[g.id]&&dias(ult[g.id].dia,d)>=ESPERA[ult[g.id].r]);
 const viejo=(a,b)=>ult[a.id].dia<ult[b.id].dia?-1:1;
 /* uno que le encantó vuelve tras dos nuevos seguidos */
 const rep=x=>H.some(y=>y!==x&&y.juego===x.juego&&y.dia<x.dia),u2=H.slice(-2),fav=listo.filter(g=>ult[g.id].r==='si').sort(viejo);
 if(fav.length&&(!nuevos.length||(u2.length===2&&!u2.some(rep))))return fav[0];
 if(nuevos.length){const nota=g=>G.indexOf(g)+(g.tema===ut?6:0)-2*Math.max(-3,Math.min(3,gana[g.tema]||0));return nuevos.sort((a,b)=>nota(a)-nota(b))[0]}
 return(listo.length?listo:c).sort(viejo)[0]}
const por=id=>G.find(g=>g.id===id);

/* lo que se ve un día: lo apuntado manda; en los que vienen, lo que saldría si todo va «pasó» */
function delDia(d,hoy,jug,datos){const y=jug.find(x=>x.dia===d);if(y&&por(y.juego))return por(y.juego);
 const ant=jug.filter(x=>x.dia<d).sort((a,b)=>a.dia<b.dia?-1:1);
 if(d>hoy)for(let k=hoy;k<d;k=mas(k,1))if(!ant.some(x=>x.dia===k)){ant.push({dia:k,juego:toca(k,ant.filter(x=>x.dia<k),datos).id,r:'ok'});ant.sort((a,b)=>a.dia<b.dia?-1:1)}
 return toca(d,ant,datos)}
/* para la tablet, que no sabe quién la usa: sin «mamá» ni «papá» */
const NEU=[['{yo} ahora vuelve','ahora vuelvo'],['aquí está {yo}','aquí estoy'],['ven con {yo}','ven conmigo'],['para {yo}','para mí'],['¿diga? ¿{yo}?','¿diga? ¿quién es?'],['Encuentra a {yo}','Encuéntrame'],['¿dónde está {yo}?','¿dónde estoy?']];
const neutro=t=>NEU.reduce((a,[x,y])=>a.split(x).join(y),t);
const api={neutro,G,por,delDia,mas,sem,meses,dias};
if(typeof module!=='undefined')module.exports=api;else window.Juegos=api;
})();
