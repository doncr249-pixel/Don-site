-- ============================================================
-- اختياري: إشعار تلغرام عند كل طلب جديد
-- 1) افتح @BotFather في تلغرام ← /newbot ← خذ التوكن
-- 2) ابعث رسالة للبوت، ثم افتح:
--    https://api.telegram.org/bot<التوكن>/getUpdates  وخذ chat.id
-- 3) بدّل القيمتين تحت، والصق الملف في SQL Editor ← Run
-- ============================================================
create extension if not exists pg_net;

insert into public.private_settings(key, value) values
  ('telegram_token', 'PASTE_TOKEN_HERE'),
  ('telegram_chat_id', 'PASTE_CHAT_ID_HERE')
on conflict (key) do update set value = excluded.value;

create or replace function public.notify_order() returns trigger
language plpgsql security definer set search_path = public as $$
declare tok text; chat text; txt text;
begin
  select value into tok from public.private_settings where key = 'telegram_token';
  select value into chat from public.private_settings where key = 'telegram_chat_id';
  if tok is null or chat is null or tok like 'PASTE%' or chat like 'PASTE%' then
    return new;
  end if;
  txt := format(E'🛒 طلب جديد #%s\nالاسم: %s\nالهاتف: %s\nالولاية: %s\nالمجموع: %s دج\nالدفع: %s',
                new.id, new.name, new.phone, new.wilaya, new.total,
                case new.payment when 'cod' then 'عند الاستلام' else 'إلكتروني' end);
  perform net.http_post(
    url := 'https://api.telegram.org/bot' || tok || '/sendMessage',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := jsonb_build_object('chat_id', chat, 'text', txt)
  );
  return new;
exception when others then
  return new;  -- ما نضيّعوش الطلب إذا فشل الإشعار
end $$;

drop trigger if exists trg_notify_order on public.orders;
create trigger trg_notify_order after insert on public.orders
  for each row execute function public.notify_order();
