import os as _os, json as _json
HERE=_os.path.dirname(_os.path.abspath(__file__))
ROOT=_os.path.abspath(_os.path.join(HERE,'..','..'))+'/'
_B=_json.load(open(ROOT+'brand.json',encoding='utf-8'))
import json,html,re,os
BASE="https://doncr249-pixel.github.io/Don-site/"
R=ROOT
P=json.load(open(HERE+'/products.json'))
FR={'habba-baraka':("Huile de nigelle","100 ml","Huiles"),'argan':("Huile d'argan","50 ml","Huiles"),'honey':("Miel naturel","500 g","Miel"),
    'soap':("Savon naturel","pièce","Soins"),'hand-cream':("Crème pour les mains","75 ml","Soins"),'shampoo':("Shampoing naturel","250 ml","Soins")}
brand="Boutique Nature"
fmt=lambda n:f"{n:,}".replace(","," ")+" DA"
for p in P:
    p['n'],p['d'],p['c']=(p['nfr'],p.get('dfr') or p['desc'],p.get('cfr') or p['cat']) if p.get('nfr') else FR.get(p['slug'],(p['name'],p['desc'],p['cat']))
# ---------- product pages ----------
os.makedirs(R+'fr/p',exist_ok=True)
for p in P:
    src=open(R+f"p/{p['slug']}.html",encoding='utf-8').read()
    url=f"{BASE}fr/p/{p['slug']}.html"
    ar=f"{BASE}p/{p['slug']}.html"
    n,d,c=p['n'],p['d'],p['c']
    desc=f"Achetez {n} ({d}) à {fmt(p['price'])}. Livraison dans les 58 wilayas, paiement à la livraison."
    ld={"@context":"https://schema.org","@type":"Product","name":f"{n} {d}","description":desc,"sku":str(p['id']),"category":c,"brand":{"@type":"Brand","name":brand},
        "offers":{"@type":"Offer","url":url,"priceCurrency":"DZD","price":str(p['price']),"priceValidUntil":"2027-12-31","availability":"https://schema.org/InStock","itemCondition":"https://schema.org/NewCondition"}}
    css=re.search(r'<style>(.*?)</style>',src,re.S).group(1)
    css=css.replace('text-align:right','text-align:left').replace('padding-right:20px','padding-left:20px').replace('margin-right:8px','margin-left:8px')
    rel="".join(f'<a href="{q["slug"]}.html"><span>{q["e"]}</span>{html.escape(q["n"])}<br><b style="color:#1f6f5c">{fmt(q["price"])}</b></a>' for q in P if q['id']!=p['id'])
    old=f'<span class="old">{fmt(p["old"])}</span>' if p.get('old') else ''
    page=f'''<!DOCTYPE html>
<html lang="fr" dir="ltr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(n)} {html.escape(d)} | {brand}</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="robots" content="index,follow"><meta name="theme-color" content="#1f6f5c">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="ar-DZ" href="{ar}"><link rel="alternate" hreflang="fr" href="{url}">
<meta property="og:type" content="product"><meta property="og:locale" content="fr_FR"><meta property="og:site_name" content="{brand}">
<meta property="og:title" content="{html.escape(n)} {html.escape(d)}"><meta property="og:description" content="{html.escape(desc)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{BASE}og/{p['slug']}-fr.png">
<link rel="icon" href="../../favicon.png" sizes="48x48" type="image/png">
<script type="application/ld+json">{json.dumps(ld,ensure_ascii=False)}</script>
<style>{css}</style></head><body>
<nav><a class="logo" href="../">🌿 {brand}</a><a class="cart" href="../#cart">🛒 Panier <span id="count">0</span></a></nav>
<main>
<div class="crumb"><a href="../">Accueil</a> › {html.escape(n)}</div>
<div class="d">
<div class="pic" role="img" aria-label="{html.escape(n)}">{p['e']}</div>
<div>
<h1>{html.escape(n)}</h1>
<p>{html.escape(d)} · {html.escape(c)}</p>
<div class="price">{fmt(p['price'])}{old}</div>
<ul><li>Livraison dans les 58 wilayas</li><li>Paiement à la livraison ou par carte</li><li>Échange si le produit arrive défectueux</li></ul>
<div id="vars"></div>
<button class="btn b1" id="add">Ajouter au panier</button>
<a class="btn b2" id="wa" href="#" target="_blank" rel="noopener">💬 Commander via WhatsApp</a>
<button class="btn" id="share" type="button" style="background:#fff;border:1px solid #1f6f5c;color:#1f6f5c">📤 Partager</button>
</div></div>
<section id="rvs" style="display:none"><h2 id="rvh"></h2><div id="rv"></div></section>
<h2>Autres produits</h2>
<div class="g">{rel}</div>
</main>
<footer>© 2026 {brand} · <a href="../">Retour à la boutique</a></footer>
<script src="../../config.js"></script>
<script src="../../site.js"></script>
'''
    tail=src[src.index('<script>\nconst PID'):]
    tail=tail.replace('location.href="../#cart"','location.href="../#cart"')
    open(R+f"fr/p/{p['slug']}.html","w",encoding='utf-8').write(page+tail)
# ---------- index ----------
s=open(R+'index.html',encoding='utf-8').read()
s=re.sub(r'<script type="application/ld\+json">.*?</script>\n?','',s,flags=re.S)
s=re.sub(r'<!--LD-->|<!--/LD-->','',s)
cards="".join(f'<div class="p"><a class="pic" href="p/{p["slug"]}.html">{p["e"]}</a><div class="pb"><h3><a href="p/{p["slug"]}.html">{html.escape(p["n"])}</a></h3><small>{html.escape(p["d"])}</small><div class="price">{fmt(p["price"])}'+(f'<span class="old">{fmt(p["old"])}</span>' if p.get("old") else '')+'</div><button class="add">Ajouter au panier</button></div></div>' for p in P)
s=re.sub(r'<!--SSR-->.*?<!--/SSR-->','<!--SSR-->'+cards+'<!--/SSR-->',s,flags=re.S)
names=", ".join(p['n'] for p in P)
s=re.sub(r'<!--ABOUT-->.*?<!--/ABOUT-->',f'<section id="about"><h2>À propos</h2><p style="text-align:center;max-width:720px;margin:0 auto">{brand} est une boutique en ligne algérienne de soins naturels. Nous vendons : {names}. Livraison dans les 58 wilayas, paiement à la livraison possible. Prix en dinars algériens (DA).</p></section>',s,flags=re.S)
s=re.sub(r'<!--GUIDES-->.*?<!--/GUIDES-->','',s,flags=re.S)
M=[('<html lang="ar" dir="rtl">','<html lang="fr" dir="ltr">'),
('<title>متجر الطبيعة | منتجات العناية الطبيعية</title>',f'<title>{brand} | Soins naturels en Algérie</title>'),
('منتجات عناية طبيعية بتوصيل لـ 58 ولاية، الدفع عند الاستلام أو بالبطاقة الذهبية / CIB.','Produits de soin naturels livrés dans les 58 wilayas, paiement à la livraison ou par carte Edahabia / CIB.'),
('property="og:locale" content="ar_DZ"','property="og:locale" content="fr_FR"'),
('<meta property="og:title" content="متجر الطبيعة | منتجات العناية الطبيعية">',f'<meta property="og:title" content="{brand} | Soins naturels en Algérie">'),
('property="og:site_name" content="متجر الطبيعة"',f'property="og:site_name" content="{brand}"'),
('🚚 توصيل لـ 58 ولاية · الدفع عند الاستلام متاح','🚚 Livraison dans les 58 wilayas · Paiement à la livraison'),
('🌿 متجر الطبيعة',f'🌿 {brand}'),
('<a class="lang" href="fr/" hreflang="fr" lang="fr">Français</a>','<a class="lang" href="../" hreflang="ar" lang="ar">العربية</a>'),
('🛒 السلة <b','🛒 Panier <b'),
('عناية طبيعية، بجودة تثق فيها','Des soins naturels, une qualité de confiance'),
('منتجات طبيعية مختارة بعناية، توصلك لباب الدار، وتدفع كي تستلم أو بالبطاقة.','Des produits naturels soigneusement choisis, livrés chez vous. Payez à la réception ou par carte.'),
('تسوّق دروك','Acheter maintenant'),
('توصيل سريع','Livraison rapide'),('الدفع عند الاستلام</div>','Paiement à la livraison</div>'),('دفع إلكتروني','Paiement en ligne'),('استبدال مضمون','Échange garanti'),
('<h2>منتجاتنا</h2>','<h2>Nos produits</h2>'),
('كيفاش تطلب؟','Comment commander ?'),
('اختار المنتجات وزيدها للسلة','Choisissez vos produits et ajoutez-les au panier'),
('عمّر معلوماتك: الاسم، الهاتف، الولاية','Renseignez votre nom, téléphone et wilaya'),
('اختار طريقة الدفع وأكّد الطلب','Choisissez le paiement et confirmez'),
('نتصلو بيك ونوصلولك الطلب','Nous vous appelons et livrons votre commande'),
('أسئلة متكررة','Questions fréquentes'),
('واش كاين دفع عند الاستلام؟','Le paiement à la livraison est-il possible ?'),('إيه، تدفع للموصّل كي تستلم طلبك.','Oui, vous payez au livreur à la réception.'),
('كم تدوم مدة التوصيل؟','Quel est le délai de livraison ?'),('تختلف المدة حسب الولاية، ونؤكدها لك عند تأكيد الطلب.','Il varie selon la wilaya et vous est confirmé à la validation de la commande.'),
('كيفاش نستبدل منتج؟','Comment échanger un produit ?'),('إذا وصلك منتج فيه مشكل، اتصل بنا في أقرب وقت ونتكفل بالاستبدال.','Si un produit arrive défectueux, contactez-nous rapidement et nous nous chargeons de l’échange.'),
(f'© 2026 متجر الطبيعة · كل الحقوق محفوظة',f'© 2026 {brand} · Tous droits réservés'),
('📦 تتبع طلبي','📦 Suivre ma commande'),
('👤 طلباتي','👤 Mes commandes'),
('اتصل بنا','Appelez-nous'),('>واتساب<','>WhatsApp<'),('aria-label="واتساب"','aria-label="WhatsApp"'),
('aria-label="السلة"','aria-label="Panier"'),('🛒 سلتك','🛒 Votre panier'),('aria-label="إغلاق"','aria-label="Fermer"'),
('<span>المجموع</span>','<span>Sous-total</span>'),('<span>التوصيل</span>','<span>Livraison</span>'),('<span>الإجمالي</span>','<span>Total</span>'),
('0 دج','0 DA'),('إتمام الطلب','Passer la commande'),('معلومات الطلب','Vos informations'),
('الاسم الكامل','Nom complet'),('رقم الهاتف','Téléphone'),('>الولاية<','>Wilaya<'),('العنوان / البلدية','Adresse / commune'),
('نوع التوصيل','Type de livraison'),('<span>للمنزل</span>','<span>À domicile</span>'),('<span>للمكتب</span>','<span>Au bureau</span>'),
('طريقة الدفع','Mode de paiement'),('💵 عند الاستلام','💵 À la livraison'),('💳 بطاقة ذهبية / CIB','💳 Edahabia / CIB'),('💳 Google Pay / بطاقة دولية','💳 Google Pay / Carte'),
('تأكيد الطلب','Confirmer la commande'),
('href="account.html"','href="../account.html?l=fr"'),('href="track.html"','href="track.html"')]
for a,b in M: s=s.replace(a,b)
# canonical / alternates
s=re.sub(r'<link rel="canonical" href="[^"]*">',f'<link rel="canonical" href="{BASE}fr/">',s)
s=re.sub(r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">','',s)
s=s.replace('<meta property="og:url" content="'+BASE+'">',f'<link rel="alternate" hreflang="ar-DZ" href="{BASE}"><link rel="alternate" hreflang="fr" href="{BASE}fr/"><meta property="og:url" content="{BASE}fr/">')
# asset paths
for a in ['favicon.png','apple-touch-icon.png','manifest.webmanifest','config.js','site.js']:
    s=s.replace(f'"{a}"',f'"../{a}"')
s=s.replace('content="'+BASE+'og.png"','content="'+BASE+'og.png"')
sd={"@context":"https://schema.org","@type":"Store","name":brand,"url":BASE+"fr/","inLanguage":"fr","currenciesAccepted":"DZD","areaServed":"DZ"}
il={"@context":"https://schema.org","@type":"ItemList","name":"Produits "+brand,"itemListElement":[{"@type":"ListItem","position":i+1,"url":f"{BASE}fr/p/{p['slug']}.html","name":p['n']} for i,p in enumerate(P)]}
s=s.replace('<style>','<script type="application/ld+json">'+json.dumps(sd,ensure_ascii=False)+'</script>\n<script type="application/ld+json">'+json.dumps(il,ensure_ascii=False)+'</script>\n<style>',1)
s=s.replace('pattern="0[5-7][0-9]{8}"','pattern="0[5-7][0-9]{8}"')
open(R+'fr/index.html','w',encoding='utf-8').write(s)
# ---------- track ----------
t=open(R+'track.html',encoding='utf-8').read()
t=t.replace('<html lang="ar" dir="rtl">','<html lang="fr" dir="ltr">').replace('تتبع طلبي | متجر الطبيعة',f'Suivre ma commande | {brand}').replace('متجر الطبيعة',brand)
for a in ['favicon.png','config.js','site.js']: t=t.replace(f'"{a}"',f'"../{a}"')
t=t.replace('href="index.html"','href="./"')
open(R+'fr/track.html','w',encoding='utf-8').write(t)
# ---------- sitemap / llms with hreflang ----------
urls=[(BASE,BASE+'fr/')]+[(f"{BASE}p/{p['slug']}.html",f"{BASE}fr/p/{p['slug']}.html") for p in P]
sm=open(R+'sitemap.xml',encoding='utf-8').read()
sm=re.sub(r'<url><loc>https://[^<]*/fr/[^<]*</loc>.*?</url>\n','',sm)
add="".join(f"<url><loc>{f}</loc><lastmod>2026-12-20</lastmod></url>\n" for a,f in urls)
sm=sm.replace('</urlset>',add+'</urlset>')
open(R+'sitemap.xml','w',encoding='utf-8').write(sm)
l=open(R+'llms.txt',encoding='utf-8').read()
if '/fr/' not in l:
    l+=f"\n## Français\n- [Boutique (FR)]({BASE}fr/): {brand}, soins naturels, livraison 58 wilayas, paiement à la livraison\n"+"".join(f"- [{p['n']} ({p['d']})]({BASE}fr/p/{p['slug']}.html): {fmt(p['price'])}\n" for p in P)
    open(R+'llms.txt','w',encoding='utf-8').write(l)
print("fr done")
