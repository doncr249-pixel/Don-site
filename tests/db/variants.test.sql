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
