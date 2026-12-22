// يستقبل إشعار Stripe (checkout.session.completed)، يتحقق من التوقيع Stripe-Signature ويؤكد الطلب
const URL_ = Deno.env.get("SUPABASE_URL")!;
const SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const rest = (path: string, init: RequestInit = {}) =>
  fetch(`${URL_}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: SVC, Authorization: `Bearer ${SVC}`, "content-type": "application/json", Prefer: "return=representation", ...(init.headers || {}) },
  });

async function hmacHex(secret: string, body: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(body)));
  return [...sig].map((x) => x.toString(16).padStart(2, "0")).join("");
}
function safeEq(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  const raw = await req.text();
  const hdr = req.headers.get("stripe-signature") || "";
  const sec = await (await rest("private_settings?key=eq.stripe_whsec&select=value")).json();
  const whsec = Array.isArray(sec) && sec[0] ? sec[0].value : "";
  if (!whsec || !hdr) return new Response("forbidden", { status: 403 });

  // الصيغة: t=...,v1=...
  const parts: Record<string, string[]> = {};
  for (const p of hdr.split(",")) { const [k, v] = p.split("="); if (k && v) (parts[k.trim()] ||= []).push(v.trim()); }
  const t = Number((parts.t || [])[0]);
  if (!t || Math.abs(Date.now() / 1000 - t) > 300) return new Response("forbidden", { status: 403 });
  const expect = await hmacHex(whsec, `${t}.${raw}`);
  if (!(parts.v1 || []).some((v) => safeEq(v, expect))) return new Response("forbidden", { status: 403 });

  let ev: any;
  try { ev = JSON.parse(raw); } catch { return new Response("bad", { status: 400 }); }
  const ok = ev.type === "checkout.session.completed" || ev.type === "checkout.session.async_payment_succeeded";
  const ses = ev.data && ev.data.object;
  if (!ok || !ses || !ses.id) return new Response("ignored", { status: 200 });
  if (ses.payment_status !== "paid") return new Response("not paid", { status: 200 });

  const found = await (await rest(`orders?payment_ref=eq.${encodeURIComponent(ses.id)}&select=id,total,paid,status`)).json();
  const o = Array.isArray(found) ? found[0] : null;
  if (!o) return new Response("no order", { status: 200 });
  if (o.paid) return new Response("ok", { status: 200 });

  // تحقق من المبلغ: نقارنه بالمبلغ المحسوب بسعر الصرف الحالي (هامش 3% لتغيّر السعر)
  const rows = await (await rest("settings?key=in.(stripe_currency,stripe_rate)&select=key,value")).json();
  const S: Record<string, string> = {};
  if (Array.isArray(rows)) for (const r of rows) S[r.key] = r.value;
  const rate = Number(S.stripe_rate);
  const cur = (S.stripe_currency || "usd").toLowerCase();
  const want = rate > 0 ? (o.total / rate) * 100 : 0;
  const got = Number(ses.amount_total);
  if (String(ses.currency).toLowerCase() !== cur || !want || Math.abs(got - want) > want * 0.03 + 1) {
    await rest(`orders?id=eq.${o.id}`, { method: "PATCH", body: JSON.stringify({ note: "⚠️ مبلغ الدفع لا يطابق الطلب: " + got + " " + ses.currency }) });
    return new Response("amount mismatch", { status: 200 });
  }
  const patch: Record<string, unknown> = { paid: true, paid_at: new Date().toISOString() };
  if (o.status === "new") patch.status = "confirmed";
  await rest(`orders?id=eq.${o.id}`, { method: "PATCH", body: JSON.stringify(patch) });
  return new Response("ok", { status: 200 });
});
