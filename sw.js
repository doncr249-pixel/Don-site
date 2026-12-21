/* Service Worker: ملفات المتجر الثابتة فقط. لا يلمس Supabase ولا لوحة التحكم ولا الدفع. */
const V="v3";
const CORE=["./","index.html","site.js","favicon.png","manifest.webmanifest"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).catch(()=>{}));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||u.origin!==location.origin)return;                  // الطلبات الخارجية (Supabase...) ما نلمسوهاش
  if(/admin\.html$|track\.html$|\/fr\/track\.html$/.test(u.pathname))return; // لوحة التحكم والتتبع دائما من الشبكة
  if(u.search.includes("paid=")||/config\.js$/.test(u.pathname))return;   // config.js دائما طازج
  // stale-while-revalidate
  e.respondWith(caches.open(V).then(async c=>{
    const hit=await c.match(r);
    const net=fetch(r).then(res=>{if(res.ok&&(res.type==="basic"))c.put(r,res.clone());return res}).catch(()=>hit);
    return hit||net;
  }));
});
