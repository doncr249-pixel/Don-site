import os as _os, json as _json
HERE=_os.path.dirname(_os.path.abspath(__file__))
ROOT=_os.path.abspath(_os.path.join(HERE,'..','..'))+'/'
_B=_json.load(open(ROOT+'brand.json',encoding='utf-8'))
import json,html,os
BASE="https://doncr249-pixel.github.io/Don-site/"
P=json.load(open(HERE+'/products.json'))
out=ROOT+'p'; os.makedirs(out,exist_ok=True)
# حذف صفحات منتجات لم تعد موجودة/فعّالة (وصور معاينتها)
_keep={p['slug'] for p in P}
for _d,_suf in ((ROOT+'p','.html'),(ROOT+'fr/p','.html'),(ROOT+'og','.png')):
    if os.path.isdir(_d):
        for _f in os.listdir(_d):
            _slug=_f[:-len(_suf)].removesuffix('-fr') if _d.endswith('og') else _f[:-len(_suf)]
            if _f.endswith(_suf) and _slug not in _keep: os.remove(os.path.join(_d,_f))

fmt=lambda n:f"{n:,}".replace(","," ")+" دج"
CSS='''*{box-sizing:border-box;margin:0;padding:0}body{font-family:Tahoma,Arial,sans-serif;background:#faf8f4;color:#222;line-height:1.8}a{color:inherit}
nav{background:#fff;box-shadow:0 1px 8px rgba(0,0,0,.08);display:flex;justify-content:space-between;align-items:center;padding:12px 16px}
.logo{font-weight:bold;font-size:1.3rem;color:#1f6f5c;text-decoration:none}.cart{background:#1f6f5c;color:#fff;border-radius:24px;padding:8px 18px;text-decoration:none}
main{max-width:900px;margin:0 auto;padding:20px 16px 60px}.crumb{font-size:.85rem;color:#666;margin-bottom:14px}
.d{display:grid;grid-template-columns:1fr 1fr;gap:24px;background:#fff;border-radius:14px;padding:20px;box-shadow:0 2px 8px rgba(0,0,0,.07)}
@media(max-width:640px){.d{grid-template-columns:1fr}}
.pic{display:flex;align-items:center;justify-content:center;font-size:7rem;background:linear-gradient(135deg,#e9f3ef,#f6efe0);border-radius:12px;min-height:220px}
h1{color:#1f6f5c;font-size:1.5rem}.price{color:#1f6f5c;font-weight:bold;font-size:1.4rem;margin:8px 0}.old{color:#777;text-decoration:line-through;font-size:.95rem;font-weight:normal;margin-right:8px}
ul{padding-right:20px;margin:10px 0}.btn{display:block;width:100%;border:0;border-radius:10px;padding:13px;font-size:1rem;font-family:inherit;cursor:pointer;text-align:center;text-decoration:none;margin-top:10px}
.b1{background:#e8a33d;color:#222;font-weight:bold}.b2{background:#25d366;color:#fff}
h2{color:#1f6f5c;margin:30px 0 12px}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.g a{background:#fff;border-radius:12px;padding:14px;text-align:center;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.07)}.g span{font-size:2.4rem;display:block}
table.sp{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.07)}table.sp th,table.sp td{padding:10px 14px;border-bottom:1px solid #eee;text-align:right}table.sp th{width:35%;background:#f3f7f5;color:#1f6f5c}details{background:#fff;border-radius:10px;padding:12px 16px;margin-bottom:8px;box-shadow:0 1px 6px rgba(0,0,0,.06)}summary{font-weight:bold;cursor:pointer}details p{margin-top:6px;color:#555}
footer{background:#164f41;color:#fff;text-align:center;padding:22px 16px;font-size:.9rem}'''
for p in P:
    url=f"{BASE}p/{p['slug']}.html"
    name=html.escape(p['name']); desc=html.escape(p['desc'])
    title=f"{p['name']} {p['desc']} | متجر الطبيعة"
    d=f"اشتري {p['name']} ({p['desc']}) بسعر {fmt(p['price'])}. توصيل لـ 58 ولاية والدفع عند الاستلام."
    ld={"@context":"https://schema.org","@type":"Product","name":f"{p['name']} {p['desc']}","description":d,"sku":str(p['id']),
        "category":p['cat'],"brand":{"@type":"Brand","name":"متجر الطبيعة"},
        "offers":{"@type":"Offer","url":url,"priceCurrency":"DZD","price":str(p['price']),"priceValidUntil":"2027-12-31","availability":"https://schema.org/InStock","itemCondition":"https://schema.org/NewCondition"}}
    bc={"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
        {"@type":"ListItem","position":1,"name":"الرئيسية","item":BASE},
        {"@type":"ListItem","position":2,"name":p['name'],"item":url}]}
    faq=[("كم سعر %s؟"%p['name'],"سعر %s (%s) هو %s."%(p['name'],p['desc'],fmt(p['price']))),
         ("واش كاين توصيل؟","نعم، نوصل لـ 58 ولاية. التوصيل مجاني للطلبات فوق 8000 دج، وإلا يضاف سعر التوصيل عند تأكيد الطلب."),
         ("كيفاش ندفع؟","تقدر تدفع عند الاستلام. الدفع الإلكتروني بالبطاقة الذهبية أو CIB يتوفر عند تفعيله في المتجر.")]
    fl={"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faq]}
    faqh="".join(f"<details><summary>{html.escape(q)}</summary><p>{html.escape(a)}</p></details>" for q,a in faq)
    spec=f'<table class="sp"><tr><th>المنتج</th><td>{name}</td></tr><tr><th>الحجم</th><td>{desc}</td></tr><tr><th>الفئة</th><td>{html.escape(p["cat"])}</td></tr><tr><th>السعر</th><td>{fmt(p["price"])}</td></tr><tr><th>العملة</th><td>الدينار الجزائري (DZD)</td></tr><tr><th>التوفر</th><td>متوفر</td></tr><tr><th>التوصيل</th><td>58 ولاية</td></tr><tr><th>الدفع</th><td>عند الاستلام</td></tr></table>'
    GL={'honey':('honey','كيف تختار العسل الطبيعي'),'argan':('argan-oil','زيت الأركان: الغذائي والتجميلي'),'habba-baraka':('black-seed-oil','كيف تشتري زيت حبة البركة وتخزنه')}
    guidelink=(f'<h2>دليل الشراء</h2><p><a href="../guide/{GL[p["slug"]][0]}.html">{GL[p["slug"]][1]}</a></p>' if p['slug'] in GL else '')
    old=f'<span class="old">{fmt(p["old"])}</span>' if p.get('old') else ''
    rel="".join(f'<a href="{q["slug"]}.html"><span>{q["e"]}</span>{html.escape(q["name"])}<br><b style="color:#1f6f5c">{fmt(q["price"])}</b></a>' for q in P if q['id']!=p['id'])
    page=f'''<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(d)}">
<meta name="robots" content="index,follow"><meta name="theme-color" content="#1f6f5c">
<link rel="canonical" href="{url}">
<meta property="og:type" content="product"><meta property="og:locale" content="ar_DZ"><meta property="og:site_name" content="متجر الطبيعة">
<meta property="og:title" content="{html.escape(title)}"><meta property="og:description" content="{html.escape(d)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{BASE}og/{p['slug']}.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../favicon.png" sizes="48x48" type="image/png"><link rel="apple-touch-icon" href="../apple-touch-icon.png">
<link rel="alternate" hreflang="ar-DZ" href="{url}">
<script type="application/ld+json">{json.dumps(ld,ensure_ascii=False)}</script>
<script type="application/ld+json">{json.dumps(bc,ensure_ascii=False)}</script>
<script type="application/ld+json">{json.dumps(fl,ensure_ascii=False)}</script>
<style>{CSS}</style></head><body>
<nav><a class="logo" href="../">🌿 متجر الطبيعة</a><a class="cart" href="../#cart">🛒 السلة <span id="count">0</span></a></nav>
<main>
<div class="crumb"><a href="../">الرئيسية</a> › {name}</div>
<div class="d">
<div class="pic" role="img" aria-label="{name}">{p['e']}</div>
<div>
<h1>{name}</h1>
<p>{desc} · {html.escape(p['cat'])}</p>
<div class="price">{fmt(p['price'])}{old}</div>
<ul><li>توصيل لـ 58 ولاية</li><li>الدفع عند الاستلام أو بالبطاقة</li><li>استبدال إذا وصلك المنتج فيه مشكل</li></ul>
<div id="vars"></div>
<button class="btn b1" id="add">أضف للسلة</button>
<a class="btn b2" id="wa" href="#" target="_blank" rel="noopener">💬 اطلب عبر واتساب</a>
<button class="btn" id="share" type="button" style="background:#fff;border:1px solid #1f6f5c;color:#1f6f5c">📤 شارك مع صاحبك</button>
</div></div>
<h2>مواصفات المنتج</h2>
{spec}
<h2>أسئلة شائعة</h2>
{faqh}
{guidelink}
<section id="rvs" style="display:none"><h2 id="rvh"></h2><div id="rv"></div></section>
<h2>منتجات أخرى</h2>
<div class="g">{rel}</div>
</main>
<footer>© 2026 متجر الطبيعة · <a href="../">العودة للمتجر</a></footer>
<script src="../config.js"></script>\n<script src="../site.js"></script>
<script>
const PID={p['id']};
function cnt(){{try{{const c=JSON.parse(localStorage.getItem("cart")||"[]");document.getElementById("count").textContent=c.reduce((s,i)=>s+i.q,0)}}catch(e){{}}}}
document.getElementById("add").onclick=()=>{{if(!addToStoredCart(PID))return;
const p=PRODUCTS.find(x=>x.id===PID);track("AddToCart",{{value:(getVar(p,SELV)||p).price,currency:"DZD",content_ids:[String(PID)],content_type:"product"}});location.href="../#cart"}};
function setWa(){{const p=PRODUCTS.find(x=>x.id===PID);if(!p)return;document.getElementById("wa").href="https://wa.me/"+CONFIG.whatsapp+"?text="+encodeURIComponent(T("waHello")+pn(p)+" ("+pd(p)+")")}}
function sync(){{const p=PRODUCTS.find(x=>x.id===PID);if(!p)return;
const pr=document.querySelector(".price");if(pr){{pr.textContent=money(p.price);if(p.old){{const o=document.createElement("span");o.className="old";o.textContent=money(p.old);pr.append(o)}}}}
if(p.img){{const d=document.querySelector(".pic");const im=document.createElement("img");im.src=p.img;im.alt=p.name;im.decoding="async";im.setAttribute("fetchpriority","high");im.style.cssText="width:100%;height:100%;object-fit:cover;border-radius:12px";d.textContent="";d.append(im)}}
initVariants(p);initGallery(p);
if(p.inStock===false){{const b=document.getElementById("add");b.disabled=true;b.textContent=T("soldOut");b.style.opacity=".5"}}}}
function showReviews(){{loadReviews(PID).then(rs=>{{if(!rs.length)return;document.getElementById("rvh").textContent=T("reviews")+" ("+(rs.reduce((a,r)=>a+r.rating,0)/rs.length).toFixed(1)+"/5)";const box=document.getElementById("rv");box.replaceChildren();rs.forEach(r=>{{const d=document.createElement("div");d.style.cssText="background:#fff;border-radius:10px;padding:10px 14px;margin-bottom:8px;box-shadow:0 1px 4px rgba(0,0,0,.06)";const t=document.createElement("div");t.textContent=stars(r.rating)+"  "+r.name;t.style.color="#c98a1a";const p=document.createElement("div");p.textContent=r.body||"";d.append(t,p);if(r.photo&&/^data:image\/(webp|jpeg);base64,/.test(r.photo)){{const im=document.createElement("img");im.src=r.photo;im.alt="";im.loading="lazy";im.style.cssText="max-width:120px;max-height:120px;border-radius:8px;display:block;margin-top:6px";d.append(im)}}box.append(d)}});document.getElementById("rvs").style.display=""}})}}
setWa();loadRemote().then(()=>{{setWa();sync();showReviews()}});
cnt();
</script></body></html>'''
    open(f"{out}/{p['slug']}.html","w",encoding="utf-8").write(page)
urls=[BASE]+[f"{BASE}p/{p['slug']}.html" for p in P]
sm='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+"".join(f"<url><loc>{u}</loc><lastmod>2026-12-20</lastmod></url>\n" for u in urls)+"</urlset>\n"
open(ROOT+'sitemap.xml','w').write(sm)
open(ROOT+'robots.txt','w').write(f"User-agent: *\nAllow: /\nSitemap: {BASE}sitemap.xml\n")
print(len(P),"pages")

# ===== index: static (no-JS) content for AI crawlers =====
import re
ip=ROOT+'index.html'
s=open(ip,encoding='utf-8').read()
cards="".join(
 f'<div class="p"><a class="pic" href="p/{p["slug"]}.html">{p["e"]}</a><div class="pb"><h3><a href="p/{p["slug"]}.html">{html.escape(p["name"])}</a></h3><small>{html.escape(p["desc"])}</small><div class="price">{fmt(p["price"])}'
 +(f'<span class="old">{fmt(p["old"])}</span>' if p.get("old") else '')+'</div><button class="add">أضف للسلة</button></div></div>' for p in P)
s=re.sub(r'<div class="grid" id="grid">.*?</div>(?=\s*</section>)', '<div class="grid" id="grid"><!--SSR-->'+cards+'<!--/SSR--></div>', s, count=1, flags=re.S) if '<!--SSR-->' not in s else re.sub(r'<!--SSR-->.*?<!--/SSR-->','<!--SSR-->'+cards+'<!--/SSR-->',s,flags=re.S)
names="، ".join(p['name'] for p in P)
about=f'''<!--ABOUT--><section id="about">
  <h2>عن المتجر</h2>
  <p style="text-align:center;max-width:720px;margin:0 auto">متجر الطبيعة متجر إلكتروني جزائري لمنتجات العناية الطبيعية. نبيع: {names}. نوصل لـ 58 ولاية، ويمكنك الدفع عند الاستلام. الأسعار بالدينار الجزائري، وكل منتج له صفحة فيها السعر والحجم والمواصفات.</p>
</section><!--/ABOUT-->'''
if '<!--ABOUT-->' in s: s=re.sub(r'<!--ABOUT-->.*?<!--/ABOUT-->',about,s,flags=re.S)
else: s=s.replace('<section>\n  <h2>كيفاش تطلب؟</h2>',about+'\n\n<section>\n  <h2>كيفاش تطلب؟</h2>',1)
# FAQ text: remove edit notes, neutral statements
s=s.replace('من 2 إلى 6 أيام حسب الولاية. عدّل هذا النص بمدتك الحقيقية.','تختلف المدة حسب الولاية، ونؤكدها لك عند تأكيد الطلب.')
s=s.replace('إذا وصلك منتج فيه مشكل، اتصل بنا في أقرب وقت ونعوضوهولك. عدّل هذا النص بسياستك.','إذا وصلك منتج فيه مشكل، اتصل بنا في أقرب وقت ونتكفل بالاستبدال.')
# ItemList + FAQ JSON-LD
il={"@context":"https://schema.org","@type":"ItemList","name":"منتجات متجر الطبيعة","itemListElement":[{"@type":"ListItem","position":i+1,"url":f"{BASE}p/{p['slug']}.html","name":p['name']} for i,p in enumerate(P)]}
fq=[("واش كاين دفع عند الاستلام؟","نعم، تدفع للموصّل عند استلام طلبك."),
    ("كم تدوم مدة التوصيل؟","تختلف المدة حسب الولاية، ونؤكدها لك عند تأكيد الطلب."),
    ("كيفاش نستبدل منتج؟","إذا وصلك منتج فيه مشكل، اتصل بنا في أقرب وقت ونتكفل بالاستبدال.")]
fl={"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in fq]}
ld=f'<!--LD--><script type="application/ld+json">{json.dumps(il,ensure_ascii=False)}</script>\n<script type="application/ld+json">{json.dumps(fl,ensure_ascii=False)}</script><!--/LD-->\n'
if '<!--LD-->' in s: s=re.sub(r'<!--LD-->.*?<!--/LD-->\n',ld,s,flags=re.S)
else: s=s.replace('<style>',ld+'<style>',1)
open(ip,'w',encoding='utf-8').write(s)

# ===== llms.txt + robots.txt =====
lines=[f"- [{p['name']} ({p['desc']})]({BASE}p/{p['slug']}.html): {fmt(p['price'])}" for p in P]
open(ROOT+'llms.txt','w',encoding='utf-8').write(f"""# متجر الطبيعة

> متجر إلكتروني جزائري لمنتجات العناية الطبيعية. التوصيل لـ 58 ولاية، الدفع عند الاستلام، الأسعار بالدينار الجزائري (DZD).

## المنتجات
"""+"\n".join(lines)+f"""

## الصفحات
- [الصفحة الرئيسية]({BASE}): كل المنتجات، طريقة الطلب، أسئلة شائعة
- [خريطة الموقع]({BASE}sitemap.xml)
""")
bots=["OAI-SearchBot","ChatGPT-User","GPTBot","Claude-SearchBot","Claude-User","ClaudeBot","PerplexityBot","Perplexity-User","Google-Extended","Googlebot","Bingbot"]
open(ROOT+'robots.txt','w').write("User-agent: *\nAllow: /\n\n"+"".join(f"User-agent: {b}\nAllow: /\n\n" for b in bots)+f"Sitemap: {BASE}sitemap.xml\n")
open(ROOT+'sitemap.xml','w').write(sm.replace("</urlset>",f"<url><loc>{BASE}llms.txt</loc><lastmod>2026-12-20</lastmod></url>\n</urlset>") if False else sm)
print("index+llms done")
