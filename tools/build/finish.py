#!/usr/bin/env python3
"""آخر خطوة بعد التوليد: المولّدات تكتب الاسم والرابط الافتراضيين، وهنا نبدّلهم بقيم brand.json
(باش إعادة البناء ما تمسحش إعادة تسمية المتجر)."""
import json, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
DEF = {"name": "متجر الطبيعة", "base": "https://doncr249-pixel.github.io/Don-site/", "name_fr": "Boutique Nature"}
cfg = json.load(open(os.path.join(ROOT, "brand.json"), encoding="utf-8"))
pairs = [(DEF[k], cfg[k]) for k in ("base", "name", "name_fr") if cfg.get(k) and cfg[k] != DEF[k]]
if not pairs:
    print("brand: default, nothing to do"); raise SystemExit
EXT = (".html", ".txt", ".xml", ".webmanifest", ".md")
SKIP = {".git", "tools", "supabase", ".github", "og"}
n = 0
for d, dirs, files in os.walk(ROOT):
    dirs[:] = [x for x in dirs if x not in SKIP]
    for f in files:
        if f.endswith(EXT) or f == "site.js":
            p = os.path.join(d, f); s = open(p, encoding="utf-8").read(); t = s
            for a, b in pairs: t = t.replace(a, b)
            if t != s: open(p, "w", encoding="utf-8").write(t); n += 1
print("brand applied to", n, "files")
