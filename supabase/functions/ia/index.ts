// Función «ia»: recibe un texto (y fotos) de la app Mi rutina, lo manda a la IA y devuelve la respuesta.
// Usa Claude si hay secreto ANTHROPIC_API_KEY; si no, Gemini (GEMINI_API_KEY). Las claves viven solo aquí. ai_bump() cuenta el uso y ai_spend() el coste.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const out = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const MODELS: Record<string, string[]> = {
  lite: ["gemini-3.5-flash-lite", "gemini-3.5-flash"],
  default: ["gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite"],
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return out(405, { code: "method" });
  const akey = Deno.env.get("ANTHROPIC_API_KEY");
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!akey && !key) return out(503, { code: "no_key", msg: "Falta la clave de la IA" });
  const auth = req.headers.get("Authorization") || "";
  // Cuenta el uso de hoy (y comprueba que la sesión es válida)
  const sb = Deno.env.get("SUPABASE_URL")!, anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const b = await fetch(`${sb}/rest/v1/rpc/ai_bump`, {
    method: "POST",
    headers: { apikey: anon, Authorization: auth, "Content-Type": "application/json" },
    body: "{}",
  });
  if (!b.ok) return out(401, { code: "noauth" });

  let body: { prompt?: string; images?: { mime: string; data: string }[]; json?: boolean; tier?: string };
  try { body = await req.json(); } catch { return out(400, { code: "bad_json" }); }
  const prompt = String(body.prompt || "").slice(0, 20000);
  const imgs = (Array.isArray(body.images) ? body.images : []).slice(0, 4);
  if (!prompt && !imgs.length) return out(400, { code: "empty" });
  if (akey) {
    // Claude (Haiku): barato y sin restricciones para usuarios en Europa
    const content: unknown[] = [];
    for (const im of imgs) if (im && typeof im.data === "string" && im.data.length < 8_000_000) content.push({ type: "image", source: { type: "base64", media_type: im.mime || "image/jpeg", data: im.data } });
    content.push({ type: "text", text: prompt + (body.json ? "\n\nResponde únicamente con el JSON, sin texto antes ni después." : "") });
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": akey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: Deno.env.get("CLAUDE_MODEL") || "claude-haiku-5-5", max_tokens: 2000, messages: [{ role: "user", content }] }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return out(502, { code: r.status === 429 ? "rate_limited" : "upstream", msg: j?.error?.message || String(r.status) });
    // Apunta el coste aproximado (Haiku 5.5: 0,10 $/M entrada y 0,50 $/M salida; ×5 si la entrada pasa de 100K)
    try {
      const it = Number(j?.usage?.input_tokens || 0) + Number(j?.usage?.cache_read_input_tokens || 0) + Number(j?.usage?.cache_creation_input_tokens || 0), ot = Number(j?.usage?.output_tokens || 0), k = it > 100000 ? 5 : 1;
      const cost = (it * 0.10 + ot * 0.50) * k / 1e6;
      await fetch(`${sb}/rest/v1/rpc/ai_spend`, { method: "POST", headers: { apikey: anon, Authorization: auth, "Content-Type": "application/json" }, body: JSON.stringify({ cost }) });
    } catch (_) { /* no bloquea la respuesta */ }
    const text = (j?.content || []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
    if (!body.json) return out(200, { text, model: j.model });
    const m = text.match(/[\[{][\s\S]*[\]}]/);
    try { return out(200, { json: JSON.parse(m ? m[0] : text), model: j.model }); }
    catch { return out(200, { code: "invalid_json", text, model: j.model }); }
  }
  const parts: unknown[] = [{ text: prompt }];
  for (const im of imgs) {
    if (im && typeof im.data === "string" && im.data.length < 8_000_000) parts.push({ inline_data: { mime_type: im.mime || "image/jpeg", data: im.data } });
  }
  const genCfg: Record<string, unknown> = { temperature: 0.2 };
  if (body.json) genCfg.responseMimeType = "application/json";
  let last = "";
  for (const model of MODELS[body.tier === "lite" ? "lite" : "default"]) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key! },
      body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: genCfg }),
    });
    if (r.status === 404) { last = "model_not_found " + model; continue; }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return out(502, { code: r.status === 429 ? "rate_limited" : "upstream", msg: j?.error?.message || String(r.status) });
    const text = (j?.candidates?.[0]?.content?.parts || []).map((p: { text?: string }) => p.text || "").join("");
    if (!body.json) return out(200, { text, model });
    try { return out(200, { json: JSON.parse(text), model }); }
    catch { return out(200, { code: "invalid_json", text, model }); }
  }
  return out(502, { code: "upstream", msg: last });
});
