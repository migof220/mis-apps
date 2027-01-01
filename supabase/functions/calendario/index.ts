// Función «calendario»: lee (solo lectura) el Google Calendar del dueño de Mi rutina a través de su dirección secreta iCal.
// Añade las marcas guardadas en la base de datos (marcas.js).
// La dirección se guarda en su fila privada de docs (app=tareas, col=config, id=cal) y nunca se devuelve a la app.
import ICAL from "npm:ical.js@2.1.0";
import { expand } from "./ics.js";
import { conMarcas } from "./marcas.js";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const out = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const OWNER = "3854aeb9-0e9d-4ede-9c70-0d11a65ff967";
const URL_OK = /^https:\/\/calendar\.google\.com\/calendar\/ical\/[^\/\s?#]+\/private-[A-Za-z0-9]+\/basic\.ics$/;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return out(405, { code: "method" });
  const sb = Deno.env.get("SUPABASE_URL")!, anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const H = { apikey: anon, Authorization: req.headers.get("Authorization") || "", "Content-Type": "application/json" };
  const ur = await fetch(`${sb}/auth/v1/user`, { headers: H });
  const me = ur.ok ? await ur.json() : null;
  if (!me?.id) return out(401, { code: "noauth" });
  if (me.id !== OWNER) return out(403, { code: "forbidden" });

  let body: { url?: string; disconnect?: boolean; from?: string; to?: string };
  try { body = await req.json(); } catch { return out(400, { code: "bad_json" }); }
  const save = (url: string | null) => fetch(`${sb}/rest/v1/docs?on_conflict=user_id,app,col,id`, {
    method: "POST", headers: { ...H, Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ app: "tareas", col: "config", id: "cal", data: url ? { url } : {}, deleted: !url }),
  });
  if (body.disconnect) return (await save(null)).ok ? out(200, { ok: true }) : out(502, { code: "save" });

  const from = new Date(String(body.from)), to = new Date(String(body.to));
  if (isNaN(+from) || isNaN(+to) || +to <= +from || +to - +from > 120 * 864e5) return out(400, { code: "range" });

  let url = String(body.url || "").trim();
  const fresh = !!url;
  if (fresh && !URL_OK.test(url)) return out(400, { code: "bad_url" });
  if (!fresh) {
    const r = await fetch(`${sb}/rest/v1/docs?app=eq.tareas&col=eq.config&id=eq.cal&deleted=is.false&select=data`, { headers: H });
    if (!r.ok) return out(502, { code: "upstream" });
    url = (await r.json())?.[0]?.data?.url || "";
    if (!URL_OK.test(url)) return out(200, { code: "no_url" });
  }
  // las marcas se piden a la vez que el calendario. Si fallan o tardan, se sigue sin ellas
  const dia = (t: number) => new Date(t).toISOString().slice(0, 10);
  const marcas = fetch(`${sb}/rest/v1/docs?user_id=eq.${OWNER}&app=eq.tareas&col=eq.sim&deleted=is.false&data->>d=lte.${dia(+to)}&data->>h=gte.${dia(+from - 864e5)}&select=id,data&order=id.asc`, { headers: H, signal: AbortSignal.timeout(6000) })
    .then((r) => r.ok ? r.json() : []).catch(() => []);
  let text = "";
  try {
    const r = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(20000) });
    if (r.status === 404 || r.status === 403) return out(200, { code: "bad_url" });
    if (!r.ok) return out(502, { code: "upstream" });
    text = await r.text();
  } catch { return out(502, { code: "upstream" }); }
  if (!text.startsWith("BEGIN:VCALENDAR")) return out(200, { code: "bad_url" });
  let events;
  try { events = expand(ICAL, text, from, to); } catch { return out(502, { code: "parse" }); }
  events = conMarcas(events, await marcas, from, to);
  if (fresh && !(await save(url)).ok) return out(502, { code: "save" });
  return out(200, { events });
});
