# ربط نطاق خاص (Domain) مع GitHub Pages

1. اشتر النطاق (مثلا `mystore.dz` أو `.com`).
2. عند مزود النطاق أضف سجلات DNS:
   - للنطاق الرئيسي (apex) أربعة سجلات A: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - لـ `www` سجل CNAME إلى `doncr249-pixel.github.io`
3. في GitHub: Settings ← Pages ← Custom domain: اكتب النطاق واضغط Save، ثم فعّل "Enforce HTTPS" (قد يتأخر ساعة).
4. حدّث روابط الموقع الثابتة (للقوقل):

       python3 tools/rebrand.py "اسم المتجر" "https://www.mystore.dz/"

   ثم ارفع التغييرات. ثم `og.png` يتبدّل بيدك إذا فيه الاسم القديم.
5. في Supabase ← Authentication ← URL Configuration: حط النطاق الجديد في Site URL.
6. إذا فعّلت Turnstile أضف النطاق الجديد في إعدادات Cloudflare Turnstile.
7. أضف الموقع في Google Search Console بالنطاق الجديد (`tools/gsc.py`) وأرسل `sitemap.xml`.
