#!/usr/bin/env python3
"""إضافة كود التحقق من Google Search Console لكل الصفحات العامة.

الاستعمال من جذر المستودع:
    python3 tools/gsc.py "كود-التحقق"          # من خيار "وسم HTML" في Search Console
    python3 tools/gsc.py --file google1234abcd.html   # من خيار "ملف HTML" (ينشئ الملف)

بعدها ارفع التغييرات (Commit)، ثم اضغط "تحقق" في Search Console وأرسل sitemap.xml.
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = {".git", "tools", "supabase"}
TAG = '<meta name="google-site-verification" content="%s">'

def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    if sys.argv[1] == "--file":
        name = sys.argv[2] if len(sys.argv) > 2 else ""
        if not re.fullmatch(r"google[0-9a-f]{8,32}\.html", name):
            sys.exit("اسم الملف لازم يكون مثل google1234abcd.html")
        open(os.path.join(ROOT, name), "w").write("google-site-verification: %s\n" % name)
        print("تم إنشاء", name)
        return
    code = sys.argv[1].strip()
    if not re.fullmatch(r"[A-Za-z0-9_-]{20,100}", code):
        sys.exit("الكود غير صالح")
    n = 0
    for d, dirs, files in os.walk(ROOT):
        dirs[:] = [x for x in dirs if x not in SKIP]
        for f in files:
            if not f.endswith(".html") or f in ("admin.html",) or f.startswith("google"):
                continue
            p = os.path.join(d, f)
            t = open(p, encoding="utf-8").read()
            t2 = re.sub(r'<meta name="google-site-verification" content="[^"]*">', "", t)
            t2 = t2.replace("<head>", "<head>" + TAG % code, 1)
            if t2 != t:
                open(p, "w", encoding="utf-8").write(t2)
                n += 1
    print("تم تحديث", n, "صفحة")

main()
