// Grabadora de reuniones. Autenticación propia: la tablet y la web usan una llave (x-grab-token) y el transcriptor un pase temporal (x-grab-ticket).
import { createClient } from 'jsr:@supabase/supabase-js@2';
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const B = 'grabaciones';
const OWNER = '3854aeb9-0e9d-4ede-9c70-0d11a65ff967';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const CORS = { 'Access-Control-Allow-Origin': 'https://migof220.github.io', 'Access-Control-Allow-Headers': 'content-type,authorization,x-grab-token', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin' };
const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', ...CORS } });
const sha = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const ok = <T>(r: { data: T; error: { message: string } | null }): T => { if (r.error) throw new Error(r.error.message); return r.data; };
const iso = (ms: unknown) => { const n = Number(ms); if (!Number.isFinite(n) || n < 1.6e12 || n > 4e12) throw new Error('fecha'); return new Date(n).toISOString(); };

async function newKey(user_id: string, name: string) {
  const token = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
  ok(await db.from('grab_devices').insert({ user_id, token_hash: await sha('dev:' + token), name }));
  return token;
}
async function meeting(id: string, dev: { id: string; user_id: string }, start: unknown) {
  if (!UUID.test(id)) throw new Error('id');
  ok(await db.from('grab_meetings').upsert({ id, user_id: dev.user_id, device_id: dev.id, started_at: iso(start) }, { onConflict: 'id', ignoreDuplicates: true }));
  const m = ok(await db.from('grab_meetings').select('user_id').eq('id', id).single()) as { user_id: string };
  if (m.user_id !== dev.user_id) throw new Error('id');
}
// lista = se cerró y han llegado todos los trozos
async function ready(id: string) {
  const m = ok(await db.from('grab_meetings').select('chunks,ended_at,status').eq('id', id).single()) as { chunks: number | null; ended_at: string | null; status: string };
  if (!m.ended_at || m.status !== 'subiendo') return;
  const { count, error } = await db.from('grab_chunks').select('seq', { count: 'exact', head: true }).eq('meeting_id', id);
  if (error) throw new Error(error.message);
  if ((count ?? 0) >= (m.chunks ?? 0)) ok(await db.from('grab_meetings').update({ status: 'lista' }).eq('id', id).eq('status', 'subiendo'));
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return J({ error: 'metodo' }, 405);
  const a = new URL(req.url).searchParams.get('a') ?? '';
  try {
    if (a === 'pair') {
      const { code } = await req.json();
      const h = await sha('pair:' + String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
      const t = ok(await db.from('grab_tickets').update({ used_at: new Date().toISOString() }).eq('hash', h).eq('kind', 'pair').is('used_at', null).gt('expires_at', new Date().toISOString()).select('user_id').maybeSingle()) as { user_id: string } | null;
      if (!t) return J({ error: 'codigo' }, 403);
      return J({ token: await newKey(t.user_id, 'tablet') });
    }
    if (a === 'pairuser') {
      // web: con la sesión de Mi app; solo la cuenta del dueño
      const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer /i, '');
      const { data, error } = await db.auth.getUser(jwt);
      if (error || !data.user) return J({ error: 'sesion' }, 401);
      if (data.user.id !== OWNER) return J({ error: 'cuenta' }, 403);
      return J({ token: await newKey(data.user.id, 'web') });
    }

    const tok = req.headers.get('x-grab-token');
    if (tok) {
      const dev = ok(await db.from('grab_devices').update({ last_seen: new Date().toISOString() }).eq('token_hash', await sha('dev:' + tok)).eq('revoked', false).select('id,user_id').maybeSingle()) as { id: string; user_id: string } | null;
      if (!dev) return J({ error: 'llave' }, 401);
      if (a === 'chunk') {
        // cuerpo: 4 bytes (longitud) + json {id,start,seq,idx} + audio (AAC de la tablet; webm o mp4 de la web)
        const buf = new Uint8Array(await req.arrayBuffer());
        const n = new DataView(buf.buffer).getUint32(0);
        if (n > 200000 || buf.length < n + 5 || buf.length > 20e6) return J({ error: 'cuerpo' }, 400);
        const m = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + n)));
        if (!Number.isInteger(m.seq) || m.seq < 0 || m.seq > 9999 || !Array.isArray(m.idx)) return J({ error: 'datos' }, 400);
        await meeting(m.id, dev, m.start);
        const old = ok(await db.from('grab_chunks').select('seq').eq('meeting_id', m.id).eq('seq', m.seq).maybeSingle());
        if (!old) {
          const path = `${dev.user_id}/${m.id}/${String(m.seq).padStart(4, '0')}.aac`;
          const audio = buf.slice(4 + n);
          ok(await db.storage.from(B).upload(path, audio, { contentType: 'audio/aac', upsert: true }));
          ok(await db.from('grab_chunks').insert({ meeting_id: m.id, seq: m.seq, path, bytes: audio.length, idx: m.idx }));
        }
        await ready(m.id);
        return J({ ok: true });
      }
      if (a === 'end') {
        const m = await req.json();
        await meeting(m.id, dev, m.start);
        ok(await db.from('grab_meetings').update({ ended_at: iso(m.end), chunks: Number(m.chunks) | 0, end_reason: String(m.reason ?? '').slice(0, 40) }).eq('id', m.id).is('ended_at', null));
        await ready(m.id);
        return J({ ok: true });
      }
      return J({ error: 'accion' }, 400);
    }

    const tk = req.headers.get('x-grab-ticket');
    if (tk) {
      const t = ok(await db.from('grab_tickets').select('user_id').eq('hash', await sha('worker:' + tk)).eq('kind', 'worker').gt('expires_at', new Date().toISOString()).maybeSingle()) as { user_id: string } | null;
      if (!t) return J({ error: 'pase' }, 401);
      const b = await req.json();
      if (a === 'list') {
        return J(ok(await db.from('grab_meetings').select('id,started_at,ended_at,chunks,end_reason,status,grab_chunks(seq,bytes,idx,deleted_at)').eq('user_id', t.user_id).in('status', ['lista', 'transcrita']).order('started_at')));
      }
      if (a === 'purge') {
        // borra los audios de hace más de 30 días, solo de reuniones ya transcritas
        const old = ok(await db.from('grab_meetings').select('id,grab_chunks!inner(path)').eq('user_id', t.user_id).in('status', ['transcrita', 'resumida']).lt('ended_at', new Date(Date.now() - 30 * 864e5).toISOString()).is('grab_chunks.deleted_at', null)) as { id: string; grab_chunks: { path: string }[] }[];
        let n = 0;
        for (const m of old) {
          const p = m.grab_chunks.map((c) => c.path);
          ok(await db.storage.from(B).remove(p));
          ok(await db.from('grab_chunks').update({ deleted_at: new Date().toISOString() }).eq('meeting_id', m.id));
          n += p.length;
        }
        return J({ ok: true, reuniones: old.length, borrados: n });
      }
      if (!UUID.test(b.id ?? '')) return J({ error: 'id' }, 400);
      const mt = ok(await db.from('grab_meetings').select('id,status').eq('id', b.id).eq('user_id', t.user_id).maybeSingle()) as { id: string; status: string } | null;
      if (!mt) return J({ error: 'id' }, 404);
      const cs = ok(await db.from('grab_chunks').select('seq,path,deleted_at').eq('meeting_id', b.id).order('seq')) as { seq: number; path: string; deleted_at: string | null }[];
      if (a === 'get') {
        const c = cs.find((x) => x.seq === b.seq);
        if (!c || c.deleted_at) return J({ error: 'trozo' }, 404);
        const blob = ok(await db.storage.from(B).download(c.path)) as Blob;
        return new Response(blob.stream(), { headers: { 'Content-Type': 'audio/aac' } });
      }
      if (a === 'drop') {
        // borra entera una grabación ya transcrita en la que no se entendió nada; si tiene alguna frase, se niega
        const { count, error } = await db.from('grab_lines').select('n', { count: 'exact', head: true }).eq('meeting_id', b.id);
        if (error || count !== 0 || !['transcrita', 'resumida'].includes(mt.status)) return J({ error: 'tiene texto o falta transcribir' }, 409);
        if (cs.length) ok(await db.storage.from(B).remove(cs.map((c) => c.path)));
        ok(await db.from('grab_meetings').delete().eq('id', b.id));
        return J({ ok: true });
      }
      if (a === 'lines') {
        // sustituye la transcripción completa de la reunión
        if (!Array.isArray(b.lines)) return J({ error: 'datos' }, 400);
        ok(await db.from('grab_lines').delete().eq('meeting_id', b.id));
        for (let i = 0; i < b.lines.length; i += 500) {
          ok(await db.from('grab_lines').insert(b.lines.slice(i, i + 500).map((l: { t: number; s?: string; x: string; d?: number; w?: number[] }, k: number) => ({ meeting_id: b.id, n: i + k, t: iso(l.t), speaker: l.s ?? null, txt: String(l.x), dur: Number.isFinite(l.d) ? Math.round(l.d as number) : null, w: Array.isArray(l.w) && l.w.length < 5000 && l.w.every(Number.isInteger) ? l.w : null }))));
        }
        const { count, error } = await db.from('grab_lines').select('n', { count: 'exact', head: true }).eq('meeting_id', b.id);
        if (error || count !== b.lines.length) return J({ error: 'lineas' }, 500);
        ok(await db.from('grab_meetings').update({ status: 'transcrita' }).eq('id', b.id).eq('status', 'lista'));
        return J({ ok: true, count });
      }
      return J({ error: 'accion' }, 400);
    }
    return J({ error: 'llave' }, 401);
  } catch (e) {
    console.error(a, (e as Error).message);
    return J({ error: 'fallo' }, 500);
  }
});
