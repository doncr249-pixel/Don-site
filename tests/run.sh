#!/usr/bin/env bash
# تشغيل كل الاختبارات. المتطلبات: node 22+، Postgres (PGBIN اختياري)، playwright وchrome للـ e2e (تجاوزها بـ SKIP_E2E=1).
set -u; cd "$(dirname "$0")/.."; FAIL=0; TMPD=$(mktemp -d)
step(){ echo "── $1"; }
step "syntax"; for f in site.js sw.js config.js; do [ -f $f ] && { node --check $f || FAIL=1; }; done
for f in index.html admin.html product.html; do node -e "
const s=require('fs').readFileSync('$f','utf8');for(const x of s.matchAll(/<script>([\s\S]*?)<\/script>/g)){try{new Function(x[1])}catch(e){console.log('$f',e.message);process.exit(1)}}" || FAIL=1; done
for f in tools/build/*.py; do python3 -c "import ast,sys;ast.parse(open('$f',encoding='utf-8').read())" || FAIL=1; done
step "edge functions"; for t in tests/fn/*.test.mjs; do out=$(node --experimental-strip-types "$t" 2>&1); echo "$out" | tail -3; echo "$out" | grep -q "FAIL " && FAIL=1; echo "$out" | grep -qE "FAILS 0| 0 failed" || FAIL=1; done
if [ -n "${PGPORT:-}" ]; then step "database"; export PGHOST=${PGHOST:-localhost}
  psql -q -c 'drop database if exists wtest' -c 'create database wtest' postgres >/dev/null 2>&1
  psql -q -d wtest -f tests/db/stubs.sql >/dev/null 2>&1
  sed '/create extension if not exists pg_net/d' supabase/schema.sql > "$TMPD/schema_ci.sql"
  for i in 1 2; do psql -q -d wtest -v ON_ERROR_STOP=1 -f "$TMPD/schema_ci.sql" >/dev/null 2>"$TMPD/ci_err" || { cat "$TMPD/ci_err"; FAIL=1; }; done
  psql -q -d wtest -v ON_ERROR_STOP=1 -f tests/db/variants.test.sql 2>&1 | grep -E "ERROR|DB TESTS OK|DB V9 OK|DB V10 OK|DB V11 OK|DB V12 OK|DB V13 OK|DB V14 OK" | tee "$TMPD/dbout" ; grep -q "DB V14 OK" "$TMPD/dbout" || FAIL=1; grep -q ERROR "$TMPD/dbout" && FAIL=1
fi
if [ -z "${SKIP_E2E:-}" ]; then step "browser e2e"; export REPO=$PWD PORT=${PORT:-8898}
  (python3 -m http.server $PORT >/dev/null 2>&1 & echo $! > "$TMPD/srv.pid"); sleep 1
  for t in tests/e2e/*.test.js; do out=$(node "$t" 2>&1); echo "$out" | grep -E "FAIL|FAILS" ; echo "$out" | grep -qE "FAILS 0" || FAIL=1; done
  kill "$(cat "$TMPD/srv.pid")" 2>/dev/null
fi
[ $FAIL = 0 ] && echo "ALL OK" || { echo "SOME TESTS FAILED"; exit 1; }
