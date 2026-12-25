// يتحقق من Cloudflare Turnstile ثم ينشئ الطلب عبر الدالة create_order (بمفتاح الخدمة، يبقى داخل Supabase)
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

  const sec = await (await rest("private_settings?key=eq.turnstile_secret&select=value")).json();
  const secret = Array.isArray(sec) && sec[0] ? sec[0].value : "";
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || null;
  if (!secret) return json({ message: "التحقق الأمني غير مضبوط. تواصل معنا عبر واتساب" }, 503);
  if (!b.token || typeof b.token !== "string") return json({ message: "التحقق الأمني مطلوب" }, 400);

  const form = new URLSearchParams({ secret, response: b.token });
  if (ip) form.set("remoteip", ip);
  let ok = false;
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    ok = !!(await r.json()).success;
  } catch { await logErr("order", "Turnstile verify unreachable"); return json({ message: "تعذر التحقق. حاول من جديد" }, 503); }
  if (!ok) return json({ message: "فشل التحقق الأمني. حدّث الصفحة وحاول من جديد" }, 400);

  const r = await rest("rpc/create_order", {
    method: "POST",
    body: JSON.stringify({
      p_name: b.p_name, p_phone: b.p_phone, p_wilaya: b.p_wilaya, p_address: b.p_address,
      p_payment: b.p_payment, p_items: b.p_items, p_delivery: b.p_delivery || "home",
      p_coupon: b.p_coupon || null, p_ip: ip,
    }),
  });
  const out = await r.json().catch(() => null);
  if (!r.ok && r.status >= 500) await logErr("order", "create_order " + r.status + ": " + String((out && out.message) || "").slice(0, 200));
  if (!r.ok) return json({ message: (out && out.message) || "تعذر تسجيل الطلب" }, r.status >= 500 ? 502 : 400);
  return json(out);
});
