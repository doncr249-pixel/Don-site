// ينشئ صفحة دفع Chargily لطلب موجود. المبلغ يؤخذ من قاعدة البيانات، ماشي من المتصفح.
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ message: "method" }, 405);
  let b: any;
  try { b = await req.json(); } catch { return json({ message: "طلب غير صالح" }, 400); }
  const id = Number(b.order_id);
  if (!Number.isInteger(id) || typeof b.phone !== "string") return json({ message: "طلب غير صالح" }, 400);

  // رابط العودة لازم يكون من نفس الموقع الذي أرسل الطلب
  let back: URL;
  try { back = new URL(String(b.return_url)); } catch { return json({ message: "رابط غير صالح" }, 400); }
  const origin = req.headers.get("origin");
  if (origin && origin !== back.origin) return json({ message: "رابط غير صالح" }, 400);
  if (back.protocol !== "https:" && back.hostname !== "localhost") return json({ message: "رابط غير صالح" }, 400);

  const orders = await (await rest(`orders?id=eq.${id}&phone=eq.${encodeURIComponent(b.phone)}&select=id,total,payment,paid,status`)).json();
  const o = Array.isArray(orders) ? orders[0] : null;
  if (!o || o.payment !== "online" || o.paid || o.status === "cancelled") return json({ message: "الطلب غير موجود" }, 404);

  const sec = await (await rest("private_settings?key=eq.chargily_key&select=value")).json();
  const key = Array.isArray(sec) && sec[0] ? sec[0].value : "";
  if (!key) return json({ message: "الدفع الإلكتروني غير مفعّل" }, 503);
  const modeRow = await (await rest("settings?key=eq.chargily_mode&select=value")).json();
  const live = Array.isArray(modeRow) && modeRow[0] && modeRow[0].value === "live";
  const api = live ? "https://pay.chargily.net/api/v2/checkouts" : "https://pay.chargily.net/test/api/v2/checkouts";

  const base = back.origin + back.pathname.replace(/[^/]*$/, "");
  const r = await fetch(api, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      amount: o.total, currency: "dzd",
      success_url: `${base}track.html?paid=1&o=${id}`,
      failure_url: `${base}track.html?paid=0&o=${id}`,
      webhook_endpoint: `${URL_}/functions/v1/pay-webhook`,
      metadata: [{ order_id: String(id) }],
      description: `Order #${id}`,
      locale: b.locale === "fr" ? "fr" : "ar",
    }),
  });
  const out = await r.json().catch(() => null);
  if (!r.ok || !out || !out.checkout_url) return json({ message: "تعذر إنشاء صفحة الدفع. تواصل معنا عبر واتساب" }, 502);
  await rest(`orders?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ payment_ref: out.id }) });
  return json({ checkout_url: out.checkout_url });
});
