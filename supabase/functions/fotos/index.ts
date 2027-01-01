// Fotos de fondo para la tablet. Ella dice qué tiempo hace y qué momento es; esto busca en Unsplash y devuelve los datos de varias que pegan. La clave solo está aquí, en los secretos.
// Pasa quien tenga la llave de la tablet (x-grab-token), la misma que en la función grabadora.
// La tablet carga la imagen de la dirección que da Unsplash y, al ponerla de fondo, manda el aviso que piden sus normas.
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { B, CERCA, FUERA, LUNA, MOMENTOS, TIEMPOS } from './busquedas.ts';
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });
const sha = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const baraja = <T>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const TOPE = 10, GUARDA = 6 * 3600e3;                       // peticiones a Unsplash por hora, y cuánto vale una búsqueda guardada
const REF = '?utm_source=grabadora&utm_medium=referral';
const hace = (ms: number) => new Date(Date.now() - ms).toISOString();

// una petición a Unsplash, apuntada antes de hacerla para no pasar del tope
async function pide(url: string, KEY: string) {
  const { count, error } = await db.from('fotos_uso').select('*', { count: 'exact', head: true }).gt('hora', hace(3600e3));
  if (error) throw new Error(error.message);
  if ((count ?? 0) >= TOPE) return null;
  await db.from('fotos_uso').insert({});
  await db.from('fotos_uso').delete().lt('hora', hace(7200e3));
  return await fetch(url, { headers: { Authorization: 'Client-ID ' + KEY, 'Accept-Version': 'v1' }, signal: AbortSignal.timeout(10000) });
}
type Foto = { id: string; width: number; height: number; alt_description?: string; description?: string; short_description?: string; sponsorship?: unknown; asset_type?: string; urls: { raw: string }; links: { html: string; download_location: string }; user: { name: string; links: { html: string } } };
// Fuera las de pago (vienen de plus.unsplash.com y llevan marca de agua), las patrocinadas, las ilustraciones, las pequeñas y lo que no se quiere ver.
const vale = (f: Foto, clase: string) => {
  const d = [f.alt_description, f.description, f.short_description].join(' ').replace(/bird'?s?'? ?eye/gi, ''), r = f.width / f.height;
  return !f.sponsorship && (f.asset_type ?? 'photo') === 'photo' && String(f.urls?.raw).startsWith('https://images.unsplash.com/') && !!f.links?.download_location
    && f.width >= 3840 && r >= 1.3 && r <= 2.4 && !FUERA.test(clase === 'cristal' ? d.replace(CERCA, '') : d);
};

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return J({ error: 'metodo' }, 405);
  try {
    const tok = req.headers.get('x-grab-token');
    if (!tok) return J({ error: 'llave' }, 401);
    const { data: dev, error } = await db.from('grab_devices').select('id').eq('token_hash', await sha('dev:' + tok)).eq('revoked', false).maybeSingle();
    if (error) throw new Error(error.message);
    if (!dev) return J({ error: 'llave' }, 401);
    const KEY = (Deno.env.get('UNSPLASH_KEY') ?? '').trim();
    if (!KEY) return J({ error: 'clave' }, 503);
    const { tiempo, momento, luna, tipo, aviso } = await req.json();      // tipo: el de la última foto, para no repetirlo
    if (aviso) {
      if (!/^https:\/\/api\.unsplash\.com\/photos\/[\w-]+\/download(\?[\w=&%.-]*)?$/.test(String(aviso))) return J({ error: 'datos' }, 400);
      const r = await pide(aviso, KEY); await r?.body?.cancel();
      return J({ ok: !!r?.ok }, r ? 200 : 429);
    }
    if (!TIEMPOS.includes(tiempo) || !MOMENTOS.includes(momento)) return J({ error: 'datos' }, 400);
    const L = momento === 'noche' && tiempo === 'despejado' && luna ? LUNA : B[momento][tiempo];
    const otras = L.filter((x) => x[0] !== tipo);
    await db.from('fotos_busquedas').delete().lt('hora', hace(GUARDA));
    for (const [clase, q] of baraja([...(otras.length ? otras : L)]).slice(0, 2)) {
      const pag = 1 + Math.floor(Math.random() * 3), k = q + '|' + pag;
      const { data: g } = await db.from('fotos_busquedas').select('fotos').eq('q', k).maybeSingle();
      let R = g?.fotos as unknown[] | undefined;
      if (!R) {
        const r = await pide(`https://api.unsplash.com/search/photos?orientation=landscape&content_filter=high&per_page=30&page=${pag}&query=${encodeURIComponent(q)}`, KEY);
        if (!r || r.status === 429 || r.status === 403) { await r?.body?.cancel(); return J({ error: 'limite' }, 429); }
        if (!r.ok) { await r.body?.cancel(); return J({ error: 'unsplash ' + r.status }, 502); }
        R = (((await r.json()).results ?? []) as Foto[]).filter((f) => vale(f, clase)).map((f) => ({
          id: f.id, url: f.urls.raw, ancho: f.width, alto: f.height, autor: String(f.user?.name ?? '').slice(0, 60), perfil: f.user.links.html + REF, pagina: f.links.html + REF, aviso: f.links.download_location, tipo: clase,
        }));
        await db.from('fotos_busquedas').upsert({ q: k, fotos: R, hora: new Date().toISOString() });
      }
      if (R.length) return J({ fotos: baraja([...R]).slice(0, 20) });
    }
    return J({ fotos: [] });
  } catch (e) { console.error(String(e)); return J({ error: 'fallo' }, 500); }
});
