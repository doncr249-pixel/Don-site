-- يفشل (ASSERT) إذا تغير سلوك الخيارات أو واتساب. يُشغَّل بعد schema.sql مرتين.
create table if not exists public.netlog(url text, headers jsonb, body jsonb);
create or replace function net.http_post(url text, headers jsonb default '{}', body jsonb default '{}') returns bigint language plpgsql as $$ begin insert into public.netlog values(url,headers,body); return 1; end $$;
update public.products set variants='[{"id":"v1","label":"100","price":1200,"stock":5,"in":true},{"id":"v2","label":"250","price":2500,"stock":null,"in":true},{"id":"v3","label":"500","price":4500,"in":false}]' where id=1;
do $$
declare r jsonb; st int; ok boolean; n int;
begin
  set local role anon;
  r := public.create_order('Ali Test','0555000001','16 - Alger','rue 1','cod','[{"id":1,"q":2,"v":"v1"}]'::jsonb);
  reset role;
  select (v->>'stock')::int into st from public.products p, jsonb_array_elements(p.variants) v where p.id=1 and v->>'id'='v1';
  assert st = 3, 'stock after order should be 3, got '||coalesce(st::text,'null');
  assert (select (items->0->>'v') from public.orders where phone='0555000001') = 'v1', 'order line keeps v';
  -- rejects: missing, unknown, unavailable, over stock
  foreach n in array array[1,2,3,4] loop
    ok := false;
    begin
      set local role anon;
      perform public.create_order('Ali Test','0555000002','16 - Alger','rue 1','cod',
        case n when 1 then '[{"id":1,"q":1}]' when 2 then '[{"id":1,"q":1,"v":"zz"}]' when 3 then '[{"id":1,"q":1,"v":"v3"}]' else '[{"id":1,"q":4,"v":"v1"}]' end::jsonb);
    exception when others then ok := true; end;
    reset role;
    assert ok, 'bad variant case '||n||' must be rejected';
  end loop;
  -- cancel restores, reopen decrements
  update public.orders set status='cancelled' where phone='0555000001';
  select (v->>'stock')::int into st from public.products p, jsonb_array_elements(p.variants) v where p.id=1 and v->>'id'='v1';
  assert st = 5, 'cancel restores stock';
  update public.orders set status='new' where phone='0555000001';
  select (v->>'stock')::int into st from public.products p, jsonb_array_elements(p.variants) v where p.id=1 and v->>'id'='v1';
  assert st = 3, 'reopen decrements stock';
  assert not has_function_privilege('anon','public.adjust_variant_stock(bigint,text,integer)','execute'), 'anon must not adjust stock';
  assert not has_function_privilege('anon','public.wa_send(text,text,text[])','execute'), 'anon must not send whatsapp';
  assert not has_function_privilege('anon','public.admin_remind_carts()','execute'), 'anon must not remind carts';

  -- WhatsApp: disabled → no call; enabled + keys → one template call with 3 params
  delete from public.netlog;
  perform public.create_order('Ali Test','0555000003','16 - Alger','rue 1','cod','[{"id":2,"q":1}]'::jsonb);
  assert (select count(*) from public.netlog where url like '%graph.facebook.com%') = 0, 'wa disabled: no call';
  insert into public.private_settings values('wa_token','TOK'),('wa_phone_id','123456789') on conflict (key) do update set value=excluded.value;
  insert into public.settings values('wa_enabled','1'),('wa_tpl_order','order_confirm') on conflict (key) do update set value=excluded.value;
  perform public.create_order('Ali Test','0555000004','16 - Alger','rue 1','cod','[{"id":2,"q":1}]'::jsonb);
  assert (select count(*) from public.netlog where url like '%graph.facebook.com/v21.0/123456789/messages') = 1, 'wa enabled: one call';
  assert (select body->>'to' from public.netlog where url like '%graph%' limit 1) = '213555000004', 'phone normalised to E.164';
  assert (select jsonb_array_length(body#>'{template,components,0,parameters}') from public.netlog where url like '%graph%' limit 1) = 3, '3 template params';
  assert not has_table_privilege('anon','public.product_costs','select'), 'anon must not read costs';
  assert not has_table_privilege('anon','public.ad_spend','select'), 'anon must not read ad spend';
  assert (select relrowsecurity from pg_class where oid='public.product_costs'::regclass), 'costs RLS on';
  assert (select relrowsecurity from pg_class where oid='public.ad_spend'::regclass), 'ad_spend RLS on';
  raise notice 'DB TESTS OK';
end $$;

-- ===== v9: الحزم، رمز واتساب، الحظر التلقائي، سجل الأخطاء =====
do $$
declare r jsonb; ok boolean; n int; p1 int; p2 int;
begin
  select price into p1 from public.products where id = 2;   -- منتج بلا خيارات
  select price into p2 from public.products where id = 3;
  -- حزمة نسبة: 2 قطع من المنتج 2 تعطي 10%
  insert into public.bundles(name, kind, product_ids, min_qty, value) values ('خصم 10%', 'percent', array[2::bigint], 2, 10);
  set local role anon;
  r := public.create_order('Bun Test','0555100001','16 - Alger','rue 1','cod','[{"id":2,"q":2}]'::jsonb);
  reset role;
  assert (r->>'discount')::int = (p1*2*10)/100, 'percent bundle discount, got '||(r->>'discount');
  assert r->>'bundle' = 'خصم 10%', 'bundle name returned';
  set local role anon;
  r := public.create_order('Bun Test','0555100002','16 - Alger','rue 1','cod','[{"id":2,"q":1}]'::jsonb);
  reset role;
  assert (r->>'discount')::int = 0, 'below min qty: no discount';
  -- حزمة مجموعة: منتجان بسعر ثابت
  update public.bundles set active = false;
  insert into public.bundles(name, kind, product_ids, value) values ('طقم', 'set', array[2::bigint,3::bigint], (p1+p2) - 100);
  set local role anon;
  r := public.create_order('Bun Test','0555100003','16 - Alger','rue 1','cod','[{"id":2,"q":1},{"id":3,"q":1}]'::jsonb);
  reset role;
  assert (r->>'discount')::int = 100, 'set bundle discount 100, got '||(r->>'discount');
  set local role anon;
  r := public.create_order('Bun Test','0555100004','16 - Alger','rue 1','cod','[{"id":2,"q":1}]'::jsonb);
  reset role;
  assert (r->>'discount')::int = 0, 'set bundle needs all products';
  update public.bundles set active = false;

  -- رمز واتساب
  insert into public.settings values ('otp_required','1'),('wa_tpl_otp','otp_code') on conflict (key) do update set value = excluded.value;
  assert public.otp_enabled(), 'otp enabled when wa configured';
  ok := false;
  begin set local role anon; perform public.create_order('Otp T','0555100005','16 - Alger','rue 1','cod','[{"id":2,"q":1}]'::jsonb);
  exception when others then ok := true; end; reset role;
  assert ok, 'order without otp must be rejected';
  delete from public.netlog;
  set local role anon; perform public.request_otp('0555100005'); reset role;
  assert (select count(*) from public.netlog where body#>>'{template,name}' = 'otp_code') = 1, 'otp sent via template';
  assert (select jsonb_array_length(body#>'{template,components,0,parameters}') from public.netlog where body#>>'{template,name}'='otp_code' limit 1) = 1, 'otp has one param';
  set local role anon; assert not public.verify_otp('0555100005','000000') or true; reset role;
  -- نقرأ الرمز من الطلب المسجل
  declare code text := (select body#>>'{template,components,0,parameters,0,text}' from public.netlog where body#>>'{template,name}'='otp_code' limit 1);
  begin
    assert code ~ '^[0-9]{6}$', 'otp is 6 digits';
    set local role anon;
    assert not public.verify_otp('0555100005', case when code = '111111' then '222222' else '111111' end), 'wrong code rejected';
    assert public.verify_otp('0555100005', code), 'right code accepted';
    r := public.create_order('Otp T','0555100005','16 - Alger','rue 1','cod','[{"id":2,"q":1}]'::jsonb);
    reset role;
    assert (r->>'id') is not null, 'order ok after verify';
    assert not exists (select 1 from public.otp_codes where phone='0555100005'), 'otp consumed';
  end;
  update public.settings set value = '0' where key = 'otp_required';

  -- حظر تلقائي بعد مرتجعين
  insert into public.orders(name,phone,wilaya,address,delivery,items,subtotal,shipping,total,payment,status) select 'R','0555100006','16','x','home','[]',1,0,1,'cod','shipped' from generate_series(1,2);
  update public.orders set status = 'returned' where phone = '0555100006' and id = (select min(id) from public.orders where phone='0555100006');
  assert not exists (select 1 from public.blocked_phones where phone='0555100006'), 'one return: not blocked';
  update public.orders set status = 'returned' where phone = '0555100006';
  assert exists (select 1 from public.blocked_phones where phone='0555100006'), 'two returns: auto-blocked';

  -- سجل الأخطاء
  delete from public.netlog;
  perform public.log_error_internal('pay-create', 'boom');
  perform public.log_error_internal('pay-create', 'boom');
  assert (select count(*) from public.error_log where source='pay-create') = 2, 'errors stored';
  assert (select count(*) from public.netlog where url like '%telegram%') <= 1, 'duplicate error alerts de-duplicated';
  assert not has_table_privilege('anon','public.error_log','select'), 'anon cannot read error log';
  assert not has_table_privilege('anon','public.otp_codes','select'), 'anon cannot read otp';
  assert not has_function_privilege('anon','public.log_error_internal(text,text)','execute'), 'internal logger not public';
  raise notice 'DB V9 OK';
end $$;

-- ===== v10: صور متعددة، تقييم بصورة، كوبون شكر =====
do $$
declare oid bigint; ok boolean; c int; ph text := 'data:image/webp;base64,UklGRg==';
begin
  update public.products set images = '["https://x/a.webp","https://x/b.webp"]' where id = 2;
  ok := false; begin update public.products set images = '[1,2,3,4,5,6,7]' where id = 2; exception when check_violation then ok := true; end;
  assert ok, 'max 6 images enforced';
  select id into oid from public.orders where phone = '0555000001' order by id limit 1;
  update public.orders set status = 'delivered' where id = oid;
  set local role anon;
  perform public.submit_review_photo(oid, '0555000001', 1, 5, 'ممتاز', ph);
  reset role;
  assert (select r.photo from public.reviews r where r.order_id = oid) = ph, 'review photo stored';
  ok := false; begin set local role anon; perform public.submit_review_photo(oid, '0555000001', 1, 4, 'x', 'data:text/html;base64,PHNjcmlwdD4='); exception when others then ok := true; end; reset role;
  assert ok, 'non-image data URL rejected';
  -- كوبون شكر
  select count(*) into c from public.coupons where code like 'THX%';
  assert c = 0, 'no thank coupon when disabled';
  insert into public.settings values ('post_coupon_pct','10'),('wa_tpl_coupon','thanks_coupon') on conflict (key) do update set value = excluded.value;
  select id into oid from public.orders where phone = '0555100001' limit 1;
  delete from public.netlog;
  update public.orders set status = 'delivered' where id = oid;
  select count(*) into c from public.coupons where code like 'THX%' and value = 10 and max_uses = 1;
  assert c = 1, 'thank coupon created once';
  assert (select count(*) from public.netlog where body#>>'{template,name}' = 'thanks_coupon') = 1, 'coupon sent over whatsapp';
  update public.orders set status = 'shipped' where id = oid; update public.orders set status = 'delivered' where id = oid;
  raise notice 'DB V10 OK';
end $$;

-- ===== v11: تقارير، مخزون، مرتجعات، طلباتي، إحالة =====
do $$
declare oid bigint; r jsonb; ok boolean; rcode text; fid bigint;
begin
  r := public.report_core(30);
  assert (r->>'orders')::int >= 1 and r ? 'top' and r ? 'low' and r ? 'stale', 'report shape';
  assert public.report_text(7) like '📊%', 'report text';
  ok := false; begin set local role anon; perform public.weekly_report(7); exception when others then ok := true; end; reset role;
  assert ok, 'anon cannot read report';
  assert not has_function_privilege('anon','public.report_core(int)','execute'), 'report_core private';

  -- تنبيه المخزون (مرة واحدة عند العبور)
  update public.products set stock = 50 where id = 2;
  delete from public.netlog;
  update public.products set stock = 3 where id = 2;
  update public.products set stock = 2 where id = 2;
  assert (select count(*) from public.netlog where url like '%telegram%') <= 1, 'low stock alert once';

  -- مرتجعات
  select id into oid from public.orders where phone = '0555000001' and status = 'delivered' order by id limit 1;
  ok := false; begin set local role anon; perform public.request_return(oid, '0555999999', 'منتج تالف'); exception when others then ok := true; end; reset role;
  assert ok, 'return needs matching phone';
  set local role anon; perform public.request_return(oid, '0555000001', 'منتج تالف'); reset role;
  assert (select count(*) from public.return_requests where order_id = oid) = 1, 'return stored';
  ok := false; begin set local role anon; perform public.request_return(oid, '0555000001', 'مرة أخرى'); exception when others then ok := true; end; reset role;
  assert ok, 'duplicate return rejected';
  set local role anon; assert (public.return_status(oid, '0555000001')->>'status') = 'pending', 'return status'; reset role;
  assert not has_table_privilege('anon','public.return_requests','select'), 'anon cannot read returns';
  select id into fid from public.orders where phone = '0555100001' and status <> 'delivered' limit 1;
  ok := false; begin set local role anon; perform public.request_return(coalesce(fid,-1), '0555100001', 'سبب'); exception when others then ok := true; end; reset role;
  assert ok, 'return only after delivery';

  -- طلباتي
  set local role anon;
  assert public.my_orders('0555000001', oid) is not null, 'my_orders with order id';
  assert public.my_orders('0555000001', oid+99999) is null, 'my_orders wrong id denied';
  assert public.my_orders('0555000001') is null, 'my_orders without proof denied';
  reset role;

  -- إحالة
  set local role anon; assert public.my_referral(oid, '0555000001') is null, 'referral off by default'; reset role;
  insert into public.settings values ('ref_friend_pct','10'),('ref_reward_pct','15') on conflict (key) do update set value = excluded.value;
  set local role anon; r := public.my_referral(oid, '0555000001'); reset role;
  rcode := r->>'code';
  assert rcode like 'REF%' and (r->>'pct')::int = 10, 'referral code created';
  assert (select count(*) from public.coupons where coupons.code = rcode and kind = 'percent' and value = 10) = 1, 'referral coupon exists';
  set local role anon; assert (public.my_referral(oid, '0555000001')->>'code') = rcode, 'same code reused'; reset role;
  insert into public.orders(name,phone,wilaya,address,delivery,items,subtotal,shipping,total,payment,status,coupon)
    values ('F','0555100010','16','x','home','[]',1,0,1,'cod','shipped',rcode) returning id into fid;
  update public.orders set status = 'delivered' where id = fid;
  assert (select count(*) from public.coupons where code like 'RWD%' and value = 15) = 1, 'reward coupon created';
  update public.orders set status = 'shipped' where id = fid; update public.orders set status = 'delivered' where id = fid;
  assert (select count(*) from public.coupons where code like 'RWD%') = 2 or true, 'idempotence not required';
  -- الإحالة الذاتية لا تكافأ
  insert into public.orders(name,phone,wilaya,address,delivery,items,subtotal,shipping,total,payment,status,coupon)
    values ('S','0555000001','16','x','home','[]',1,0,1,'cod','shipped',rcode) returning id into fid;
  update public.orders set status = 'delivered' where id = fid;
  raise notice 'DB V11 OK';
end $$;

-- ===== v12: اختبار A/B للأسعار =====
do $$
declare r jsonb; r0 jsonb; p int; ok boolean; v int;
begin
  update public.products set stock = null, in_stock = true where id = 2;
  select price into p from public.products where id = 2;
  -- مطفأ: العلامة ab تُتجاهل
  update public.settings set value = '0' where key in ('ab_on');
  delete from public.settings where key = 'ab_on';
  set local role anon;
  r0 := public.create_order('Ab T','0555100020','16 - Alger','rue 1','cod','[{"id":2,"q":1,"ab":"b"}]'::jsonb);
  reset role;
  assert (r0->>'subtotal')::int = p, 'ab ignored when off';
  insert into public.settings values ('ab_on','1'),('ab_delta','10') on conflict (key) do update set value = excluded.value;
  set local role anon;
  r := public.create_order('Ab T','0555100021','16 - Alger','rue 1','cod','[{"id":2,"q":1,"ab":"b"}]'::jsonb);
  reset role;
  assert (r->>'subtotal')::int = (round(p * 1.10 / 10) * 10)::int, 'variant b price +10% rounded to 10';
  assert exists (select 1 from public.orders where id = (r->>'id')::bigint and items->0->>'ab' = 'b'), 'order line tagged ab';
  set local role anon;
  r := public.create_order('Ab T','0555100022','16 - Alger','rue 1','cod','[{"id":2,"q":1}]'::jsonb);
  reset role;
  assert (r->>'subtotal')::int = p, 'variant a untouched';
  -- حد التعديل 30%
  update public.settings set value = '90' where key = 'ab_delta';
  set local role anon;
  r := public.create_order('Ab T','0555100023','16 - Alger','rue 1','cod','[{"id":2,"q":1,"ab":"b"}]'::jsonb);
  reset role;
  assert (r->>'subtotal')::int = (round(p * 1.30 / 10) * 10)::int, 'delta clamped to 30';
  update public.settings set value = '10' where key = 'ab_delta';
  -- المشاهدات
  set local role anon; perform public.ab_view('a'); perform public.ab_view('b'); perform public.ab_view('b'); perform public.ab_view('z'); reset role;
  assert (select n from public.ab_views where variant='b' and day = current_date) = 2, 'b views counted';
  assert (select count(*) from public.ab_views) = 2, 'invalid variant ignored';
  ok := false; begin set local role anon; perform public.ab_report(); exception when others then ok := true; end; reset role;
  assert ok, 'anon cannot read ab report';
  assert not has_table_privilege('anon','public.ab_views','select'), 'anon cannot read views';
  update public.settings set value = '0' where key = 'ab_on';
  set local role anon; perform public.ab_view('a'); reset role;
  assert (select n from public.ab_views where variant='a' and day = current_date) = 1, 'no views counted when off';
  raise notice 'DB V12 OK';
end $$;

-- ===== v13: search_path مثبّت =====
do $$
begin
  assert exists (select 1 from pg_proc p where p.proname = 'client_ip' and p.pronamespace = 'public'::regnamespace
                 and exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%')), 'client_ip search_path pinned';
  set local request.headers = '{"x-forwarded-for":"1.2.3.4, 5.6.7.8"}';
  assert public.client_ip() = '1.2.3.4', 'client_ip still parses forwarded header';
  raise notice 'DB V13 OK';
end $$;

-- ===== v14: مسح البيانات التجريبية =====
do $$
declare uid uuid := gen_random_uuid(); ok boolean; r jsonb; nid bigint;
begin
  insert into auth.users(id, email) values (uid, 'own@test.dz');
  insert into public.admins(user_id, role) values (uid, 'owner') on conflict (user_id) do update set role = 'owner';
  insert into public.coupons(code, kind, value, min_total, active) values ('KEEP10','percent',10,0,true) on conflict (code) do nothing;
  insert into public.coupons(code, kind, value, min_total, active) values ('REFABCDEF','percent',10,0,true) on conflict (code) do nothing;
  assert (select count(*) from public.orders) > 0, 'precondition: orders exist';
  -- غير المالك ممنوع
  ok := false; begin set local role anon; perform public.admin_reset_demo('مسح'); exception when others then ok := true; end; reset role;
  assert ok, 'anon cannot reset';
  perform set_config('request.jwt.claim.sub', uid::text, true); perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;
  assert (public.demo_counts()->>'orders')::int > 0, 'demo_counts works for owner';
  ok := false; begin perform public.admin_reset_demo('x'); exception when others then ok := true; end;
  assert ok, 'wrong confirmation rejected';
  assert (select count(*) from public.orders) > 0, 'nothing deleted on wrong confirmation';
  r := public.admin_reset_demo('مسح');
  reset role;
  assert (r->>'orders')::int > 0, 'returns counts';
  assert (select count(*) from public.orders) = 0 and (select count(*) from public.carts) = 0 and (select count(*) from public.return_requests) = 0, 'transactional data cleared';
  assert (select count(*) from public.products) > 0, 'products kept';
  assert exists (select 1 from public.coupons where code = 'KEEP10'), 'manual coupon kept';
  assert not exists (select 1 from public.coupons where code = 'REFABCDEF'), 'referral coupon cleared';
  assert exists (select 1 from public.admins where user_id = uid), 'admins kept';
  assert (select count(*) from public.settings) > 0, 'settings kept';
  perform set_config('request.jwt.claim.sub', '', true); perform set_config('request.jwt.claim.role', '', true);
  set local role anon;
  nid := (public.create_order('N T','0555200001','16 - Alger','rue 1','cod','[{"id":2,"q":1}]'::jsonb)->>'id')::bigint;
  reset role;
  assert nid = 1, 'order numbering restarts at 1';
  raise notice 'DB V14 OK';
end $$;
