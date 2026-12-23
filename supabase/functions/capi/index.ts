// يحفظ مصدر الطلب (UTM وغيره) ويرسل حدث Purchase لـ Meta Conversions API من السيرفر.
// يتحقق من رقم الطلب + الهاتف، ويشتغل مرة واحدة فقط لكل طلب (idempotent).
const URL_ = Deno.env.get("SUPABASE_URL")!;
const SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info",
  "access-control-allow-methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "content-type": "application/json" } });
const rest = (path: string, init: RequestInit = {}) =>
  fetch(`${URL_}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: SVC, Authorization: `Bearer ${SVC}`, "content-type": "application/json", ...(init.headers || {}) },
  });

async function sha256(v: string) {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)));
  return [...d].map((x) => x.toString(16).padStart(2, "0")).join("");
}
const clean = (v: unknown, n = 120) => (typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, "").slice(0, n) : "");
// هاتف جزائري 05XXXXXXXX → 2135XXXXXXXX
function e164(p: string) {
  const d = p.replace(/\D/g, "");
  if (d.startsWith("213")) return d;
  if (d.startsWith("0")) return "213" + d.slice(1);
  return d;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ message: "method" }, 405);
  let b: any;
  try { b = await req.json(); } catch { return json({ message: "bad" }, 400); }
  const id = Number(b.order_id);
  if (!Number.isInteger(id) || typeof b.phone !== "string") return json({ message: "bad" }, 400);

  const rows = await (await rest(`orders?id=eq.${id}&phone=eq.${encodeURIComponent(b.phone)}&select=id,name,total,items,source,created_at`)).json();
  const o = Array.isArray(rows) ? rows[0] : null;
  if (!o) return json({ ok: false }, 404);
  if (o.source) return json({ ok: true, dup: true });                         // مرة واحدة فقط
  if (Date.now() - new Date(o.created_at).getTime() > 30 * 60 * 1000) return json({ ok: false }, 410);

  const s = b.src && typeof b.src === "object" ? b.src : {};
  const src = {
    utm_source: clean(s.utm_source, 60), utm_medium: clean(s.utm_medium, 60), utm_campaign: clean(s.utm_campaign, 100),
    utm_content: clean(s.utm_content, 100), ref: clean(s.ref, 80), landing: clean(s.landing, 160),
    fbclid: s.fbclid ? true : false, ttclid: s.ttclid ? true : false,
  };
  const guess = src.utm_source || (src.fbclid ? "facebook" : src.ttclid ? "tiktok" : src.ref) || "direct";
  const stored = { ...src, channel: String(guess).toLowerCase().slice(0, 40) };
  await rest(`orders?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ source: stored }) });

  // Meta Conversions API (اختياري: يلزم Pixel ID + Access Token)
  try {
    const st = await (await rest("settings?key=in.(pixel_id,meta_test_event_code)&select=key,value")).json();
    const S: Record<string, string> = {};
    if (Array.isArray(st)) for (const r of st) S[r.key] = r.value;
    const sec = await (await rest("private_settings?key=eq.meta_capi_token&select=value")).json();
    const tok = Array.isArray(sec) && sec[0] ? sec[0].value : "";
    if (/^[0-9]{5,20}$/.test(S.pixel_id || "") && tok) {
      const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
      const ud: Record<string, unknown> = {
        ph: [await sha256(e164(b.phone))],
        country: [await sha256("dz")],
        client_user_agent: clean(req.headers.get("user-agent") || "", 300),
      };
      if (ip) ud.client_ip_address = ip;
      if (b.fbp) ud.fbp = clean(b.fbp, 80);
      if (b.fbc) ud.fbc = clean(b.fbc, 120);
      const first = String(o.name || "").trim().split(/\s+/)[0];
      if (first) ud.fn = [await sha256(first.toLowerCase())];
      const items = Array.isArray(o.items) ? o.items : [];
      const payload: Record<string, unknown> = {
        data: [{
          event_name: "Purchase",
          event_time: Math.floor(Date.now() / 1000),
          event_id: clean(b.event_id, 60) || "o" + id,
          action_source: "website",
          event_source_url: clean(b.page, 300) || undefined,
          user_data: ud,
          custom_data: {
            currency: "DZD", value: o.total, content_type: "product",
            content_ids: items.map((i: any) => String(i.id)).filter((x: string) => x && x !== "undefined"),
            num_items: items.reduce((a: number, i: any) => a + (Number(i.q) || 1), 0),
          },
        }],
      };
      if (S.meta_test_event_code) payload.test_event_code = S.meta_test_event_code;
      await fetch(`https://graph.facebook.com/v19.0/${S.pixel_id}/events?access_token=${encodeURIComponent(tok)}`, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload),
      });
    }
  } catch (_) { /* لا نفشل الطلب بسبب التتبع */ }
  return json({ ok: true });
});
