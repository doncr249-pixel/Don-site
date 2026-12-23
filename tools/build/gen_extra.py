import os as _os, json as _json
HERE=_os.path.dirname(_os.path.abspath(__file__))
ROOT=_os.path.abspath(_os.path.join(HERE,'..','..'))+'/'
_B=_json.load(open(ROOT+'brand.json',encoding='utf-8'))
import json,html,os,re
BASE="https://doncr249-pixel.github.io/Don-site/"
P=json.load(open(HERE+'/products.json'))
R=ROOT.rstrip('/')
os.makedirs(R+'/guide',exist_ok=True)
CSS=open(HERE+'/gen.py',encoding='utf-8').read().split("CSS='''")[1].split("'''")[0]
CSS+="\narticle{background:#fff;border-radius:14px;padding:22px;box-shadow:0 2px 8px rgba(0,0,0,.07)}article h2{margin:22px 0 6px;font-size:1.15rem}article p{margin-bottom:8px}.note{background:#fff7e6;border-radius:10px;padding:12px;margin-top:16px;font-size:.92rem}.cta{display:inline-block;background:#e8a33d;color:#222;font-weight:bold;padding:10px 22px;border-radius:24px;text-decoration:none;margin-top:10px}"
G=[
("honey","كيف تختار العسل الطبيعي: 6 نقاط قبل الشراء","نصائح عملية لقراءة ملصق العسل، وفهم التبلور، وتخزينه بشكل صحيح.",
 [("اقرأ الملصق جيدا","يجب أن يذكر الملصق الوزن الصافي، واسم المنتج أو النحال، وبلد أو منطقة الإنتاج، ونوع الزهور إن وُجد، وتاريخ التعبئة أو الصلاحية. غياب هذه المعلومات سبب كاف لطرح الأسئلة على البائع."),
  ("التبلور أمر طبيعي","قد يتبلور العسل ويصبح متماسكا مع مرور الوقت، وهذا لا يعني أنه مغشوش. يمكنك إعادته إلى القوام السائل بوضع العبوة في ماء دافئ (ليس ساخنا) مع التحريك."),
  ("احذر السعر المنخفض جدا","إذا كان السعر أقل بكثير من سعر السوق فاسأل عن المصدر وطريقة الإنتاج قبل الشراء."),
  ("اسأل البائع","اسأل عن المنطقة وموسم الجني وطريقة التعبئة. البائع الجاد يجيب بوضوح."),
  ("التخزين","احفظ العسل في عبوة محكمة الإغلاق، بعيدا عن الرطوبة وأشعة الشمس المباشرة، وفي درجة حرارة الغرفة. تجنب تسخينه بحرارة عالية."),
  ("تنبيه مهم","لا يُعطى العسل للرضّع دون سنة من العمر.")],
 "honey","العسل الطبيعي"),
("argan-oil","زيت الأركان: الفرق بين الغذائي والتجميلي وكيف تقرأ الملصق","شرح الفرق بين نوعي زيت الأركان ونقاط التحقق من الملصق قبل الشراء.",
 [("أصل الزيت","يُستخرج زيت الأركان من نوى ثمار شجرة الأركان، وتنمو هذه الشجرة أساسا في جنوب غرب المغرب."),
  ("نوعان مختلفان","الزيت الغذائي يُصنع من نوى محمّصة، أما الزيت التجميلي فيُصنع من نوى غير محمّصة. تأكد من النوع المكتوب على العبوة واستعمله في الغرض المخصص له."),
  ("قائمة المكونات","يجب أن تكون قائمة المكونات بسيطة: زيت الأركان فقط. اسمه العلمي على الملصقات التجميلية: Argania Spinosa Kernel Oil."),
  ("العبوة والتخزين","فضّل العبوات الزجاجية الداكنة، واحفظ الزيت بعيدا عن الضوء والحرارة وأغلق العبوة جيدا بعد كل استعمال."),
  ("جرّب قبل الاستعمال الكامل","قبل استعمال أي زيت جديد على البشرة، جرّبه على مساحة صغيرة وانتظر لتتأكد أنه لا يسبب تهيجا.")],
 "argan","زيت الأركان"),
("black-seed-oil","كيف تشتري زيت حبة البركة وتخزنه","نقاط للتحقق من الملصق والعبوة وطريقة حفظ زيت حبة البركة.",
 [("تحقق من المكوّن","اسم النبتة العلمي هو Nigella sativa. تأكد أن الملصق يذكر زيت حبة البركة فقط، دون إضافات غير معلنة."),
  ("طريقة الاستخراج","إذا كان المنتج مكتوبا عليه \"معصور على البارد\" فاسأل البائع عن ذلك، فهو معلومة يجب أن يقدمها بوضوح."),
  ("العبوة","العبوة الزجاجية الداكنة تحمي الزيت من الضوء أكثر من العبوات الشفافة."),
  ("التاريخ","ابحث عن تاريخ الإنتاج أو الصلاحية على العبوة."),
  ("التخزين","احفظه بعيدا عن الضوء والحرارة، وأغلق العبوة جيدا بعد الاستعمال.")],
 "habba-baraka","زيت حبة البركة",
 "هذه الصفحة معلومات عامة عن الشراء والتخزين وليست نصيحة طبية. إذا كنت حاملا أو تتناول دواء أو لديك حالة صحية، استشر طبيبا قبل الاستعمال."),
("buy-online-algeria","كيف تطلب من متجر إلكتروني في الجزائر بأمان","قائمة تحقق بسيطة قبل أن تطلب من أي متجر إلكتروني.",
 [("تأكد من معلومات التواصل","يجب أن تجد رقم هاتف أو واتساب يرد عليك، وأن يكون البائع واضحا في المنطقة التي يوصل إليها."),
  ("صفحات منتجات واضحة","ابحث عن السعر والحجم وحالة التوفر في صفحة المنتج. المتجر الجاد لا يخفي هذه المعلومات."),
  ("فضّل الدفع عند الاستلام","في أول طلب من متجر جديد، الدفع عند الاستلام يقلل المخاطرة."),
  ("افحص الطرد","اطلب فحص الطرد عند الاستلام إن أمكن، وتأكد أنه مطابق لطلبك."),
  ("احتفظ برقم الطلب","احتفظ برقم الطلب ورسالة التأكيد، فهي مرجعك إذا احتجت لأي متابعة."),
  ("اسأل عن الاستبدال","اسأل عن سياسة الاستبدال قبل أن تؤكد الطلب.")],
 None,None),
]
def page(slug,title,desc,secs,pslug,pname,note=None):
    url=f"{BASE}guide/{slug}.html"
    art={"@context":"https://schema.org","@type":"Article","headline":title,"description":desc,"inLanguage":"ar","datePublished":"2026-12-20","dateModified":"2026-12-20","mainEntityOfPage":url,"author":{"@type":"Organization","name":"متجر الطبيعة"},"publisher":{"@type":"Organization","name":"متجر الطبيعة"},"image":BASE+"og.png"}
    bc={"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"الرئيسية","item":BASE},{"@type":"ListItem","position":2,"name":title,"item":url}]}
    body="".join(f"<h2>{html.escape(a)}</h2><p>{html.escape(b)}</p>" for a,b in secs)
    nt=f'<div class="note">{html.escape(note)}</div>' if note else ''
    pl=next((p for p in P if p['slug']==pslug),None)
    cta=(f'<p><a class="cta" href="../p/{pslug}.html">شاهد {html.escape(pname)} في المتجر</a></p>' if pl else '<p><a class="cta" href="../">تصفح المتجر</a></p>')
    return f'''<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(title)} | متجر الطبيعة</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="robots" content="index,follow"><meta name="theme-color" content="#1f6f5c">
<link rel="canonical" href="{url}">
<link rel="icon" href="../favicon.png" sizes="48x48" type="image/png"><link rel="apple-touch-icon" href="../apple-touch-icon.png">
<link rel="alternate" hreflang="ar" href="{url}">
<meta property="og:type" content="article"><meta property="og:locale" content="ar_DZ"><meta property="og:site_name" content="متجر الطبيعة">
<meta property="og:title" content="{html.escape(title)}"><meta property="og:description" content="{html.escape(desc)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{BASE}og.png">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{json.dumps(art,ensure_ascii=False)}</script>
<script type="application/ld+json">{json.dumps(bc,ensure_ascii=False)}</script>
<style>{CSS}</style></head><body>
<nav><a class="logo" href="../">🌿 متجر الطبيعة</a><a class="cart" href="../#cart">🛒 السلة</a></nav>
<main>
<div class="crumb"><a href="../">الرئيسية</a> › دليل الشراء</div>
<article><h1>{html.escape(title)}</h1><p><small>{html.escape(desc)}</small></p>{body}{nt}{cta}</article>
</main>
<footer>© 2026 متجر الطبيعة · <a href="../">العودة للمتجر</a></footer>
<script src="../config.js"></script>\n<script src="../site.js"></script>
</body></html>'''
for g in G:
    slug,title,desc,secs,pslug,pname,*rest=g
    open(f"{R}/guide/{slug}.html","w",encoding="utf-8").write(page(slug,title,desc,secs,pslug,pname,rest[0] if rest else None))

# ---- index: head extras, <main>, guides section ----
ip=R+'/index.html'; s=open(ip,encoding='utf-8').read()
if '<!--HEAD2-->' not in s:
    s=s.replace('<meta property="og:url"','<!--HEAD2--><meta property="og:image" content="'+BASE+'og.png"><meta name="twitter:card" content="summary_large_image">\n<link rel="icon" href="favicon.png" sizes="48x48" type="image/png"><link rel="apple-touch-icon" href="apple-touch-icon.png"><link rel="manifest" href="manifest.webmanifest"><link rel="alternate" hreflang="ar-DZ" href="'+BASE+'"><!--/HEAD2-->\n<meta property="og:url"',1)
    s=s.replace('<meta name="twitter:card" content="summary">\n','',1)
if '<main>' not in s:
    s=s.replace('<div class="hero">','<main>\n<div class="hero">',1).replace('<footer>','</main>\n<footer>',1)
gl='<!--GUIDES--><section id="guides"><h2>أدلة الشراء</h2><ul style="max-width:720px;margin:0 auto;padding-right:20px">'+"".join(f'<li><a href="guide/{g[0]}.html">{html.escape(g[1])}</a></li>' for g in G)+'</ul></section><!--/GUIDES-->'
if '<!--GUIDES-->' in s: s=re.sub(r'<!--GUIDES-->.*?<!--/GUIDES-->',gl,s,flags=re.S)
else: s=s.replace('<!--/ABOUT-->','<!--/ABOUT-->\n'+gl,1)
open(ip,'w',encoding='utf-8').write(s)

# ---- manifest, sitemap, llms.txt ----
json.dump({"name":"متجر الطبيعة","short_name":"متجر الطبيعة","lang":"ar","dir":"rtl","start_url":"./","display":"standalone","background_color":"#faf8f4","theme_color":"#1f6f5c","icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"}]},open(R+'/manifest.webmanifest','w',encoding='utf-8'),ensure_ascii=False)
urls=[BASE]+[f"{BASE}p/{p['slug']}.html" for p in P]+[f"{BASE}guide/{g[0]}.html" for g in G]
open(R+'/sitemap.xml','w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+"".join(f"<url><loc>{u}</loc><lastmod>2026-12-20</lastmod></url>\n" for u in urls)+"</urlset>\n")
l=open(R+'/llms.txt',encoding='utf-8').read()
if '## أدلة الشراء' not in l:
    l=l.rstrip()+"\n\n## أدلة الشراء\n"+"\n".join(f"- [{g[1]}]({BASE}guide/{g[0]}.html): {g[2]}" for g in G)+"\n"
    open(R+'/llms.txt','w',encoding='utf-8').write(l)
print("extra ok",len(G),"guides")
