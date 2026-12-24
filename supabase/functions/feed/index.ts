// خلاصة منتجات (RSS 2.0 + g:) لـ Facebook/Instagram Shop وGoogle Merchant وTikTok. تُقرأ مباشرة من قاعدة البيانات.
// الاستعمال: /functions/v1/feed?base=https://موقعك/المجلد/   (+ &lang=fr للنسخة الفرنسية)
const URL_ = Deno.env.get("SUPABASE_URL")!;
const SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]!));
const strip = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");

Deno.serve(async (req) => {
  if (req.method !== "GET") return new Response("method", { status: 405 });
  const u = new URL(req.url);
  let base: URL;
  try { base = new URL(u.searchParams.get("base") || ""); } catch { return new Response("base required", { status: 400 }); }
  if (base.protocol !== "https:") return new Response("https required", { status: 400 });
  const B = base.origin + base.pathname.replace(/[^/]*$/, "");
  const fr = u.searchParams.get("lang") === "fr";

  const H = { apikey: SVC, Authorization: `Bearer ${SVC}` };
  const raw = await (await fetch(`${URL_}/rest/v1/products?active=eq.true&select=*&order=id.asc`, { headers: H })).json();
  const prods = (Array.isArray(raw) ? raw : []).map((p: any) => {
    const vs = (Array.isArray(p.variants) ? p.variants : []).filter((v: any) => v && Number.isFinite(Number(v.price)) && v.in !== false);
    return vs.length ? { ...p, price: Math.min(...vs.map((v: any) => Number(v.price))), old_price: null } : p;
  });
  const st = await (await fetch(`${URL_}/rest/v1/settings?key=in.(store_name,store_name_fr)&select=key,value`, { headers: H })).json();
  const S: Record<string, string> = {};
  if (Array.isArray(st)) for (const r of st) S[r.key] = r.value;
  const brand = (fr ? S.store_name_fr : S.store_name) || S.store_name || "Store";
  const items = (Array.isArray(prods) ? prods : []).map((p: any) => {
    const name = fr && p.name_fr ? p.name_fr : p.name;
    const descr = (fr && p.descr_fr ? p.descr_fr : p.descr) || name;
    const link = `${B}${fr ? "fr/" : ""}p/${p.slug}.html`;
    const img = p.image_url || `${B}og/${p.slug}${fr ? "-fr" : ""}.png`;
    const inStock = p.in_stock !== false && (p.stock === null || p.stock === undefined || p.stock > 0);
    return `<item>
<g:id>${esc(p.slug)}</g:id>
<g:title>${esc(strip(name))}</g:title>
<g:description>${esc(strip(descr + (p.cat ? " - " + (fr && p.cat_fr ? p.cat_fr : p.cat) : "")))}</g:description>
<g:link>${esc(link)}</g:link>
<g:image_link>${esc(img)}</g:image_link>
<g:availability>${inStock ? "in stock" : "out of stock"}</g:availability>
<g:condition>new</g:condition>
<g:price>${Number(p.price).toFixed(2)} DZD</g:price>${p.old_price && p.old_price > p.price ? `
<g:sale_price>${Number(p.price).toFixed(2)} DZD</g:sale_price>` : ""}
<g:brand>${esc(brand)}</g:brand>
<g:identifier_exists>no</g:identifier_exists>
<g:product_type>${esc(fr && p.cat_fr ? p.cat_fr : p.cat)}</g:product_type>
</item>`.replace(/<g:price>[^<]*<\/g:price>\n<g:sale_price>/, `<g:price>${Number(p.old_price).toFixed(2)} DZD</g:price>\n<g:sale_price>`);
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>
<title>${esc(brand)}</title><link>${esc(B)}</link><description>${esc(brand)}</description>
${items.join("\n")}
</channel></rss>`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=900", "access-control-allow-origin": "*" } });
});
