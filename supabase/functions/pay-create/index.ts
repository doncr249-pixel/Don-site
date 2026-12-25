// ينشئ صفحة دفع (Chargily أو Stripe حسب الإعداد) لطلب موجود. المبلغ يؤخذ من قاعدة البيانات، ماشي من المتصفح.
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

// تنبيه المالك (سجل الأخطاء + تلغرام). لا يُفشل الطلب أبدا.
const logErr = async (src: string, msg: string) => {
  try { await rest("rpc/log_error_internal", { method: "POST", body: JSON.stringify({ p_src: src, p_msg: msg }) }); } catch { /* ignore */ }
};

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

  const setRows = await (await rest("settings?key=in.(online_pay,chargily_mode,stripe_currency,stripe_rate)&select=key,value")).json();
  const S: Record<string, string> = {};
  if (Array.isArray(setRows)) for (const r of setRows) S[r.key] = r.value;
  const base = back.origin + back.pathname.replace(/[^/]*$/, "");
  const secret = async (k: string) => {
    const sec = await (await rest(`private_settings?key=eq.${k}&select=value`)).json();
    return Array.isArray(sec) && sec[0] ? sec[0].value : "";
  };
  let out: any = null, checkout_url = "", ref = "";

  // online_pay: chargily | stripe | both (الزبون يختار عبر b.provider)
  const provider = S.online_pay === "both" ? (b.provider === "stripe" ? "stripe" : "chargily") : S.online_pay;
  if (provider === "stripe") {
    // Stripe Checkout: يعرض Google Pay و Apple Pay تلقائيا على الأجهزة المدعومة. Stripe ما يقبلش الدينار، فنحوّل بسعر صرف تحدده أنت.
    const key = await secret("stripe_key");
    if (!key) return json({ message: "الدفع الإلكتروني غير مفعّل" }, 503);
    const cur = (S.stripe_currency || "usd").toLowerCase();
    const rate = Number(S.stripe_rate);
    if (!["usd", "eur"].includes(cur) || !(rate > 0)) return json({ message: "الدفع الإلكتروني غير مضبوط" }, 503);
    const cents = Math.round((o.total / rate) * 100);
    if (cents < 50) return json({ message: "المبلغ صغير جدا للدفع الإلكتروني" }, 400);
    const f = new URLSearchParams();
    f.set("mode", "payment");
    f.set("success_url", `${base}track.html?paid=1&o=${id}`);
    f.set("cancel_url", `${base}track.html?paid=0&o=${id}`);
    f.set("client_reference_id", String(id));
    f.set("metadata[order_id]", String(id));
    f.set("line_items[0][quantity]", "1");
    f.set("line_items[0][price_data][currency]", cur);
    f.set("line_items[0][price_data][unit_amount]", String(cents));
    f.set("line_items[0][price_data][product_data][name]", `Order #${id}`);
    f.set("locale", b.locale === "fr" ? "fr" : "auto");
    const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "content-type": "application/x-www-form-urlencoded" },
      body: f,
    });
    out = await r.json().catch(() => null);
    if (!r.ok || !out || !out.url) { await logErr("pay-create", "Stripe " + r.status + " session failed"); } if (!r.ok || !out || !out.url) return json({ message: "تعذر إنشاء صفحة الدفع. تواصل معنا عبر واتساب" }, 502);
    checkout_url = out.url; ref = out.id;
  } else {
    const key = await secret("chargily_key");
    if (!key) return json({ message: "الدفع الإلكتروني غير مفعّل" }, 503);
    const live = S.chargily_mode === "live";
    const api = live ? "https://pay.chargily.net/api/v2/checkouts" : "https://pay.chargily.net/test/api/v2/checkouts";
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
    out = await r.json().catch(() => null);
    if (!r.ok || !out || !out.checkout_url) { await logErr("pay-create", "Chargily " + r.status + " checkout failed"); } if (!r.ok || !out || !out.checkout_url) return json({ message: "تعذر إنشاء صفحة الدفع. تواصل معنا عبر واتساب" }, 502);
    checkout_url = out.checkout_url; ref = out.id;
  }
  await rest(`orders?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ payment_ref: ref }) });
  return json({ checkout_url });
});
