// يستقبل إشعار Chargily، يتحقق من التوقيع (HMAC-SHA256 على النص الخام) ويؤكد الطلب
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
  const sig = req.headers.get("signature") || "";
  const sec = await (await rest("private_settings?key=eq.chargily_key&select=value")).json();
  const key = Array.isArray(sec) && sec[0] ? sec[0].value : "";
  if (!key || !sig) return new Response("forbidden", { status: 403 });
  if (!safeEq(await hmacHex(key, raw), sig)) return new Response("forbidden", { status: 403 });

  let ev: any;
  try { ev = JSON.parse(raw); } catch { return new Response("bad", { status: 400 }); }
  if (ev.type !== "checkout.paid" || !ev.data || !ev.data.id) return new Response("ignored", { status: 200 });

  const found = await (await rest(`orders?payment_ref=eq.${encodeURIComponent(ev.data.id)}&select=id,total,paid,status`)).json();
  const o = Array.isArray(found) ? found[0] : null;
  if (!o) return new Response("no order", { status: 200 });
  if (o.paid) return new Response("ok", { status: 200 });
  if (Number(ev.data.amount) !== Number(o.total)) {
    await rest(`orders?id=eq.${o.id}`, { method: "PATCH", body: JSON.stringify({ note: "⚠️ مبلغ الدفع لا يطابق الطلب: " + ev.data.amount }) });
    return new Response("amount mismatch", { status: 200 });
  }
  const patch: Record<string, unknown> = { paid: true, paid_at: new Date().toISOString() };
  if (o.status === "new") patch.status = "confirmed";
  await rest(`orders?id=eq.${o.id}`, { method: "PATCH", body: JSON.stringify(patch) });
  return new Response("ok", { status: 200 });
});
