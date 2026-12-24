// نسخة احتياطية كاملة (JSON) للمالك. تتطلب ترويسة x-backup-token؛ يخزَّن في القاعدة بصمتها SHA-256 فقط.
// لا تُرجع الأسرار (private_settings) ولا جدول المدراء.
const URL_ = Deno.env.get("SUPABASE_URL")!;
const SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const rest = (path: string, extra: Record<string, string> = {}) =>
  fetch(`${URL_}/rest/v1/${path}`, { headers: { apikey: SVC, Authorization: `Bearer ${SVC}`, ...extra } });
async function sha256(v: string) {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)));
  return [...d].map((x) => x.toString(16).padStart(2, "0")).join("");
}
function eq(a: string, b: string) { // مقارنة بزمن ثابت
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
// الجدول ← عمود الترتيب (مفتاح أساسي) لضمان ثبات الصفحات
const TABLES: Record<string, string> = { products: "id", settings: "key", shipping_rates: "wilaya_code", orders: "id", carts: "phone", coupons: "code", reviews: "id", blocked_phones: "phone", product_costs: "product_id,variant_id", ad_spend: "id" };
async function all(t: string, ord: string) {
  const out: unknown[] = []; const N = 1000;
  for (let off = 0; off < 1000000; off += N) {
    const r = await rest(`${t}?select=*&order=${ord.split(",").map((c) => c + ".asc").join(",")}&limit=${N}&offset=${off}`);
    if (!r.ok) throw new Error(`${t}: ${r.status}`);
    const rows = await r.json(); out.push(...rows);
    if (rows.length < N) break;
  }
  return out;
}
Deno.serve(async (req) => {
  if (req.method !== "GET" && req.method !== "POST") return new Response("method", { status: 405 });
  const tok = req.headers.get("x-backup-token") || "";
  if (tok.length < 32) return new Response("unauthorized", { status: 401 });
  const st = await (await rest("private_settings?key=eq.backup_token_hash&select=value")).json();
  const want = Array.isArray(st) && st[0]?.value ? String(st[0].value) : "";
  if (!want || !eq(await sha256(tok), want)) return new Response("unauthorized", { status: 401 });
  try {
    const data: Record<string, unknown> = { exported_at: new Date().toISOString() };
    for (const [t, ord] of Object.entries(TABLES)) data[t] = await all(t, ord);
    return new Response(JSON.stringify(data), { headers: { "content-type": "application/json", "cache-control": "no-store" } });
  } catch (e) {
    return new Response("export failed: " + String((e as Error).message).slice(0, 100), { status: 500 });
  }
});
