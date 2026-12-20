#!/usr/bin/env python3
"""تغيير اسم المتجر (ورابط الموقع) في كل الصفحات الثابتة (للقوقل والذكاء الاصطناعي).

الاستعمال من جذر المستودع:
    python3 tools/rebrand.py "اسم المتجر الجديد"
    python3 tools/rebrand.py "اسم المتجر الجديد" "https://www.mydomain.com/"

ملاحظة: صورة المشاركة og.png فيها الاسم القديم مرسوم، تتبدّل بيدك.
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXT = (".html", ".txt", ".xml", ".webmanifest", ".js", ".md")
SKIP = {".git", "tools", "supabase"}

def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    new_name = sys.argv[1].strip()
    if not (2 <= len(new_name) <= 40) or any(c in new_name for c in "<>\"'&\\"):
        sys.exit("اسم غير صالح: من 2 إلى 40 حرف، بلا < > \" ' & \\")
    new_base = sys.argv[2].strip() if len(sys.argv) > 2 else None
    if new_base:
        if not new_base.startswith("https://"):
            sys.exit("الرابط لازم يبدا بـ https://")
        if not new_base.endswith("/"):
            new_base += "/"

    cfg_path = os.path.join(ROOT, "brand.json")
    cfg = json.load(open(cfg_path, encoding="utf-8"))
    old_name, old_base = cfg["name"], cfg["base"]
    new_base = new_base or old_base

    changed = 0
    for d, dirs, files in os.walk(ROOT):
        dirs[:] = [x for x in dirs if x not in SKIP]
        for f in files:
            if not f.endswith(EXT):
                continue
            p = os.path.join(d, f)
            s = open(p, encoding="utf-8").read()
            t = s.replace(old_base, new_base).replace(old_name, new_name)
            if t != s:
                open(p, "w", encoding="utf-8").write(t)
                changed += 1
    cfg["name"], cfg["base"] = new_name, new_base
    json.dump(cfg, open(cfg_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(f"تم تحديث {changed} ملف: '{old_name}' -> '{new_name}'")

main()
