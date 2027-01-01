// Qué se busca según el tiempo y el momento del día: [tipo de sitio, búsqueda]. El tipo sirve para no poner dos seguidas iguales.
// Para quitar o añadir fotos se cambia esta lista; la tablet no se toca.
type L = [string, string][];
export const TIEMPOS = ['despejado', 'nubes', 'niebla', 'lluvia', 'tormenta', 'nieve'];
export const MOMENTOS = ['amanecer', 'dia', 'atardecer', 'noche'];
export const LUNA: L = [
  ['montana', 'full moon over mountains night'], ['mar', 'full moon over ocean night'], ['ciudad', 'full moon city skyline night'], ['desierto', 'full moon desert night'],
  ['bosque', 'full moon night trees silhouette'], ['lago', 'full moon reflection lake night'], ['pueblo', 'full moon castle night'],
];
export const B: Record<string, Record<string, L>> = {
  noche: {
    despejado: [
      ['neones', 'neon signs street night'], ['neones', 'las vegas strip night'], ['neones', 'motel neon sign night'], ['neones', 'tokyo neon street night'],
      ['ciudad', 'los angeles downtown skyline night'], ['ciudad', 'new york skyline night'], ['ciudad', 'hong kong skyline night'], ['ciudad', 'chicago night skyline river'], ['ciudad', 'singapore marina bay night'],
      ['montana', 'milky way over mountains'], ['desierto', 'starry sky desert night'], ['lago', 'starry night lake reflection'], ['aurora', 'northern lights norway'], ['aurora', 'aurora borealis iceland'],
      ['playa', 'beach night palm trees stars'], ['carretera', 'light trails highway night city'], ['pueblo', 'village lights night mountains'], ['mar', 'harbor night lights reflection'],
    ],
    nubes: [
      ['neones', 'neon lights city street night'], ['neones', 'times square night lights'], ['neones', 'seoul street night neon'], ['ciudad', 'bridge night lights river city'], ['ciudad', 'london night thames lights'],
      ['ciudad', 'san francisco bridge night'], ['ciudad', 'city skyline night clouds'], ['carretera', 'street night lights reflection'], ['pueblo', 'old town night street lanterns'], ['mar', 'amalfi coast night lights'],
    ],
    niebla: [
      ['ciudad', 'foggy street night street lamp'], ['ciudad', 'skyscrapers fog night'], ['carretera', 'foggy road night lights'], ['bosque', 'foggy forest night light'], ['neones', 'neon sign fog night'], ['ciudad', 'bridge fog night lights'],
    ],
    lluvia: [
      ['cristal', 'rain window night city lights'], ['cristal', 'raindrops glass bokeh city night'], ['cristal', 'neon lights through wet window'], ['cristal', 'rainy car window night bokeh'],
      ['neones', 'neon reflection wet street night'], ['neones', 'rainy night tokyo street neon'], ['neones', 'hotel neon sign rain night'], ['ciudad', 'rainy night city street'], ['ciudad', 'wet cobblestone street night lights'], ['carretera', 'rainy road night lights reflection'],
    ],
    tormenta: [
      ['ciudad', 'lightning over city night'], ['mar', 'lightning over sea night'], ['desierto', 'lightning storm desert night'], ['montana', 'lightning mountains night'], ['carretera', 'lightning storm field night'],
    ],
    nieve: [
      ['ciudad', 'snowy street night lights'], ['pueblo', 'snowy village night lights'], ['montana', 'snow cabin night lights'], ['bosque', 'snowy forest night'], ['neones', 'snow falling night city neon'], ['aurora', 'northern lights snow'],
    ],
  },
  dia: {
    despejado: [
      ['playa', 'caribbean beach turquoise water palm'], ['playa', 'tropical beach aerial'], ['playa', 'venice beach palm trees los angeles'], ['ciudad', 'miami beach skyline day'], ['ciudad', 'san francisco golden gate day'],
      ['montana', 'swiss alps blue sky'], ['montana', 'dolomites mountains summer'], ['lago', 'mountain lake turquoise'], ['lago', 'moraine lake canada'], ['desierto', 'monument valley desert'], ['desierto', 'sand dunes desert blue sky'],
      ['carretera', 'route 66 desert road'], ['carretera', 'scenic road mountains'], ['pueblo', 'santorini white village sea'], ['pueblo', 'hallstatt village lake'], ['bosque', 'redwood forest sunlight'], ['mar', 'cliffs ocean coast aerial'],
    ],
    nubes: [
      ['montana', 'mountains dramatic clouds'], ['montana', 'scottish highlands clouds'], ['lago', 'lake cloudy sky mountains'], ['mar', 'iceland black beach cloudy'], ['mar', 'lighthouse cloudy sea'], ['ciudad', 'new york skyline cloudy'],
      ['ciudad', 'london skyline cloudy'], ['pueblo', 'lofoten village norway'], ['carretera', 'empty road cloudy landscape'], ['bosque', 'forest river cloudy'], ['desierto', 'desert clouds landscape'],
    ],
    niebla: [
      ['bosque', 'foggy forest morning'], ['bosque', 'misty pine forest aerial'], ['montana', 'mountains sea of fog'], ['ciudad', 'golden gate bridge fog'], ['lago', 'misty lake morning'], ['carretera', 'foggy road trees'], ['pueblo', 'village fog hills'],
    ],
    lluvia: [
      ['cristal', 'rain drops on window city'], ['cristal', 'rainy window green trees'], ['ciudad', 'rainy city street umbrella'], ['ciudad', 'wet street reflection city rain'], ['bosque', 'rainforest rain mist'], ['carretera', 'wet road rain mountains'], ['mar', 'rain clouds over ocean'],
    ],
    tormenta: [
      ['mar', 'stormy sea waves'], ['desierto', 'storm clouds prairie'], ['carretera', 'storm clouds road'], ['ciudad', 'storm clouds over city'], ['montana', 'thunderstorm clouds mountains'],
    ],
    nieve: [
      ['montana', 'snowy mountains winter'], ['bosque', 'snow covered pine forest'], ['pueblo', 'snowy village switzerland'], ['lago', 'frozen lake winter mountains'], ['carretera', 'snowy road forest'], ['ciudad', 'city park snow winter'],
    ],
  },
  amanecer: {
    despejado: [
      ['playa', 'sunrise beach palm trees'], ['montana', 'sunrise mountain peaks'], ['ciudad', 'sunrise city skyline'], ['lago', 'sunrise lake reflection'], ['desierto', 'grand canyon sunrise'], ['mar', 'sunrise ocean rocks'], ['bosque', 'sunrise forest rays'], ['carretera', 'sunrise road landscape'], ['pueblo', 'village sunrise hills tuscany'],
    ],
    nubes: [
      ['montana', 'sunrise clouds mountains'], ['mar', 'cloudy sunrise sea pier'], ['ciudad', 'dawn city skyline clouds'], ['lago', 'dawn lake clouds'], ['pueblo', 'dawn harbor village'],
    ],
    niebla: [
      ['bosque', 'sunrise fog forest'], ['montana', 'sunrise misty valley'], ['lago', 'foggy lake sunrise'], ['ciudad', 'skyscrapers fog sunrise'], ['pueblo', 'tuscany fog sunrise'],
    ],
    lluvia: [
      ['cristal', 'raindrops window morning city'], ['cristal', 'rain window street lights dawn'], ['ciudad', 'rainy morning city street'], ['bosque', 'rainy forest morning'], ['neones', 'wet street neon dawn'],
    ],
    tormenta: [['mar', 'storm sunrise sea'], ['carretera', 'storm clouds sunrise field'], ['ciudad', 'lightning city dusk']],
    nieve: [['montana', 'sunrise snowy mountains'], ['bosque', 'sunrise snow forest'], ['pueblo', 'snowy village morning lights'], ['lago', 'winter lake sunrise']],
  },
  atardecer: {
    despejado: [
      ['playa', 'sunset beach palm trees california'], ['playa', 'tropical beach sunset'], ['ciudad', 'los angeles sunset palm trees skyline'], ['ciudad', 'city skyline sunset'], ['neones', 'neon sign sunset sky'], ['montana', 'sunset mountains alpenglow'],
      ['lago', 'sunset lake reflection'], ['desierto', 'desert sunset joshua tree'], ['carretera', 'sunset highway road'], ['pueblo', 'santorini sunset'], ['mar', 'sunset ocean cliffs'],
    ],
    nubes: [
      ['ciudad', 'city skyline dusk clouds'], ['ciudad', 'blue hour city bridge'], ['mar', 'dusk sea clouds lighthouse'], ['montana', 'dusk mountains clouds'], ['neones', 'blue hour street neon lights'], ['pueblo', 'blue hour village lights'],
    ],
    niebla: [['ciudad', 'foggy city dusk lights'], ['bosque', 'foggy forest dusk'], ['montana', 'sunset misty mountains layers'], ['carretera', 'foggy road dusk lights']],
    lluvia: [
      ['cristal', 'rain window dusk city lights'], ['cristal', 'raindrops windshield city lights'], ['neones', 'wet street neon dusk'], ['ciudad', 'rainy city street evening lights'], ['carretera', 'rainy road evening lights'],
    ],
    tormenta: [['ciudad', 'lightning city sunset'], ['mar', 'storm sea sunset'], ['desierto', 'storm desert sunset lightning'], ['carretera', 'storm clouds sunset road']],
    nieve: [['montana', 'snowy mountains sunset'], ['pueblo', 'snowy village dusk lights'], ['ciudad', 'snowy city evening lights'], ['bosque', 'snow forest sunset']],
  },
};
// lo que no quiere ver, por la descripción que trae la foto
export const FUERA = /\b(wom[ae]n|m[ae]n|people|person|persons|girls?|boys?|child(ren)?|kids?|bab(y|ies)|couple|lady|ladies|guys?|portrait|face|faces|selfie|model|bride|groom|tourists?|hikers?|surfers?|crowd|crowded|dancers?|musicians?|hands?|feet|legs?|food|dish|meal|coffee|tea|drink|cocktail|fruit|cake|dogs?|cats?|puppy|horses?|cows?|sheep|birds?|seagulls?|owl|wolf|lion|elephant|insects?|butterfly|animals?|wildlife|interior|indoors?|bedroom|living room|kitchen|office|studio|illustration|drawing|painting|render(ing)?|3d|digital art|collage|montage|abstract|wallpaper design|text overlay|watermark|black[- ]and[- ]white|black & white|grayscale|greyscale|monochrom\w*|flowers? close|close[- ]?up|macro|miniature|toys?)\b/i;
// en las de lluvia en el cristal, de cerca sí vale
export const CERCA = /close[- ]?up|macro|abstract/gi;
