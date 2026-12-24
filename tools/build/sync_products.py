#!/usr/bin/env python3
"""يسحب المنتجات الفعّالة من Supabase (بالمفتاح العام anon من config.js) ويكتب products.json
ثم المولّدات تبني صفحات المنتجات والـ sitemap وllms.txt. إذا ما قدرش يوصل للقاعدة يخلي الملف كما هو."""
import json, os, re, sys, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
cfg = open(os.path.join(ROOT, "config.js"), encoding="utf-8").read()
url = re.search(r'url\s*:\s*"([^"]*)"', cfg); key = re.search(r'key\s*:\s*"([^"]*)"', cfg)
U = os.environ.get("SYNC_URL") or (url.group(1) if url else ""); K = os.environ.get("SYNC_KEY") or (key.group(1) if key else "")
if not U or not K:
    print("config.js فارغ: نستعمل products.json الحالي"); sys.exit(0)
req = urllib.request.Request(U.rstrip("/") + "/rest/v1/products?active=eq.true&select=*&order=id.asc",
                             headers={"apikey": K, "Authorization": "Bearer " + K})
try:
    rows = json.load(urllib.request.urlopen(req, timeout=30))
except Exception as e:
    print("تعذر قراءة القاعدة:", e); sys.exit(0)
if not isinstance(rows, list) or not rows:
    print("لا منتجات في القاعدة: نخلي الملف كما هو"); sys.exit(0)
seen, out = set(), []
for r in rows:
    slug = (r.get("slug") or "").strip()
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,60}", slug) or slug in seen:
        print("تجاهل slug غير صالح:", slug); continue
    seen.add(slug)
    o = {"id": r["id"], "slug": slug, "name": r["name"], "desc": r.get("descr") or "", "cat": r.get("cat") or "",
         "price": r["price"], "e": r.get("emoji") or "🛍️"}
    vs = [v for v in (r.get("variants") or []) if isinstance(v, dict) and v.get("label") and isinstance(v.get("price"), (int, float))]
    if vs:
        o["price"] = min(v["price"] for v in vs if v.get("in", True) is not False) if any(v.get("in", True) is not False for v in vs) else min(v["price"] for v in vs)
        o["var"] = [{"label": v["label"], "price": v["price"]} for v in vs]
    elif r.get("old_price"): o["old"] = r["old_price"]
    if r.get("image_url"): o["img"] = r["image_url"]
    if r.get("name_fr"): o["nfr"], o["dfr"], o["cfr"] = r["name_fr"], r.get("descr_fr") or "", r.get("cat_fr") or ""
    out.append(o)
if out:
    json.dump(out, open(os.path.join(HERE, "products.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("products.json:", len(out), "منتج")
