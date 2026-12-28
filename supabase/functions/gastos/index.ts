// Gastos: la tarea mensual sube aquí las páginas de los extractos y sus movimientos (rutina/extracto.py).
// Autenticación propia: pase temporal (x-gas-ticket) creado con SQL en grab_tickets, kind 'gastos', hash sha256('gastos:'||pase).
import { createClient } from 'jsr:@supabase/supabase-js@2';
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });
const sha = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const SLUG = /^[a-z0-9][a-z0-9-]{2,79}$/;

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return J({ error: 'metodo' }, 405);
  try {
    const tk = req.headers.get('x-gas-ticket') ?? '';
    if (tk.length < 32) return J({ error: 'pase' }, 401);
    const t = await db.from('grab_tickets').select('user_id').eq('hash', await sha('gastos:' + tk)).eq('kind', 'gastos').gt('expires_at', new Date().toISOString()).maybeSingle();
    if (t.error) throw new Error(t.error.message);
    if (!t.data) return J({ error: 'pase' }, 401);
    const uid = t.data.user_id as string, q = new URL(req.url).searchParams, a = q.get('a');
    if (a === 'pagina') {
      // cuerpo: la imagen webp de una página
      const e = q.get('e') ?? '', p = Number(q.get('p'));
      if (!SLUG.test(e) || !Number.isInteger(p) || p < 1 || p > 500) return J({ error: 'datos' }, 400);
      const b = new Uint8Array(await req.arrayBuffer());
      if (b.length < 100 || b.length > 5e6) return J({ error: 'imagen' }, 400);
      const r = await db.storage.from('extractos').upload(`${uid}/${e}/${p}.webp`, b, { contentType: 'image/webp', upsert: true });
      if (r.error) throw new Error(r.error.message);
      return J({ ok: true });
    }
    if (a === 'filas') {
      // [{col:'m'|'e', id, data}]: solo añade; lo que ya existe no se toca (puede estar corregido a mano)
      const L = await req.json();
      if (!Array.isArray(L) || !L.length || L.length > 1000 || L.some((x) => !['m', 'e'].includes(x?.col) || !/^[\w-]{3,90}$/.test(x?.id ?? '') || !x.data || typeof x.data !== 'object')) return J({ error: 'datos' }, 400);
      const r = await db.from('docs').upsert(L.map((x) => ({ user_id: uid, app: 'gastos', col: x.col, id: x.id, data: x.data, deleted: false })), { onConflict: 'user_id,app,col,id', ignoreDuplicates: true }).select('col');
      if (r.error) throw new Error(r.error.message);
      return J({ ok: true, enviadas: L.length, nuevas: r.data.length });
    }
    if (a === 'lee') {
      // lo ya apuntado (movimientos y nóminas), para no repetirlo al pasar un CSV o un PDF
      const L: unknown[] = [];
      for (let n = 0; ; n += 1000) {
        const r = await db.from('docs').select('col,id,data').eq('user_id', uid).eq('app', 'gastos').in('col', ['m', 'n']).eq('deleted', false).order('col').order('id').range(n, n + 999);
        if (r.error) throw new Error(r.error.message);
        L.push(...r.data);
        if (r.data.length < 1000) break;
      }
      return J({ ok: true, filas: L });
    }
    if (a === 'completa') {
      // m: ha llegado el PDF de un movimiento del CSV. Se añade dónde está y se quita csv; lo demás se queda como esté (puede estar corregido a mano)
      // n: la nómina se ha visto en el CSV
      const L = await req.json();
      const bien = (x: any) => /^[\w-]{3,90}$/.test(x?.id ?? '') && (x.col === 'n' || x.col === 'm' && SLUG.test(x.e ?? '') && Number.isInteger(x.p) && Array.isArray(x.y) && x.y.length === 2 && x.y.every((v: unknown) => typeof v === 'number') && typeof x.a === 'string' && /^20\d\d-[01]\d-[0-3]\d$/.test(x.f ?? ''));
      if (!Array.isArray(L) || !L.length || L.length > 1000 || !L.every(bien)) return J({ error: 'datos' }, 400);
      let hechas = 0; const no: string[] = [];
      for (const x of L) {
        const fila = () => db.from('docs').select('data,updated_at').eq('user_id', uid).eq('app', 'gastos').eq('col', x.col).eq('id', x.id).eq('deleted', false).maybeSingle();
        let ok = false;
        for (let i = 0; i < 3 && !ok; i++) {
          const r = await fila();
          if (r.error) throw new Error(r.error.message);
          if (!r.data || x.col === 'm' && (!r.data.data.csv || r.data.data.e)) break;
          const d = { ...r.data.data };
          if (x.col === 'n') d.csv = 1; else { delete d.csv; Object.assign(d, { e: x.e, p: x.p, y: x.y, a: x.a, f: x.f }); }
          // solo si nadie la ha cambiado mientras tanto
          const u = await db.from('docs').update({ data: d }).eq('user_id', uid).eq('app', 'gastos').eq('col', x.col).eq('id', x.id).eq('updated_at', r.data.updated_at).select('id');
          if (u.error) throw new Error(u.error.message);
          ok = u.data.length === 1;
        }
        if (ok) hechas++; else no.push(x.id);
      }
      return J({ ok: true, hechas, no });
    }
    if (a === 'borra') {
      // quita un extracto subido por error; solo si no le queda ningún movimiento
      const e = q.get('e') ?? '';
      if (!SLUG.test(e)) return J({ error: 'datos' }, 400);
      const m = await db.from('docs').select('id').eq('user_id', uid).eq('app', 'gastos').eq('col', 'm').eq('deleted', false).eq('data->>e', e).limit(1);
      if (m.error) throw new Error(m.error.message);
      if (m.data.length) return J({ error: 'tiene movimientos' }, 409);
      const l = await db.storage.from('extractos').list(`${uid}/${e}`, { limit: 500 });
      if (l.error) throw new Error(l.error.message);
      if (l.data.length) { const r = await db.storage.from('extractos').remove(l.data.map((x) => `${uid}/${e}/${x.name}`)); if (r.error) throw new Error(r.error.message); }
      const d = await db.from('docs').update({ deleted: true }).eq('user_id', uid).eq('app', 'gastos').eq('col', 'e').eq('id', e);
      if (d.error) throw new Error(d.error.message);
      return J({ ok: true, paginas: l.data.length });
    }
    return J({ error: 'accion' }, 400);
  } catch (e) {
    console.error(String(e));
    return J({ error: 'interno' }, 500);
  }
});
