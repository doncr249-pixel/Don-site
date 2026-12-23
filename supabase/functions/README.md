# Edge Functions

ثلاث دوال. تحتاجها فقط للدفع الإلكتروني (Chargily) وحماية Turnstile. المتجر يخدم بدونها (الدفع عند الاستلام).

| الدالة | الوظيفة | JWT |
|---|---|---|
| `order` | يتحقق من Turnstile ثم ينشئ الطلب | بدون (تتحقق بنفسها) |
| `pay-create` | تنشئ صفحة دفع Chargily، المبلغ من القاعدة | بدون |
| `pay-webhook` | تستقبل إشعار Chargily وتتحقق من التوقيع ثم تؤكد الطلب | بدون (توقيع HMAC) |

## النشر
بـ Supabase CLI من جذر المستودع:

    supabase functions deploy order --no-verify-jwt
    supabase functions deploy pay-create --no-verify-jwt
    supabase functions deploy pay-webhook --no-verify-jwt

(أو من لوحة Supabase ← Edge Functions ← Deploy a new function، والصق الملف، وعطّل Verify JWT.)

المفاتيح السرية (`chargily_key`, `turnstile_secret`) تُحفظ من لوحة التحكم ← الإعدادات ولا تُكتب في الملفات.
`SUPABASE_URL` و`SUPABASE_SERVICE_ROLE_KEY` يوفّرهما Supabase تلقائيا داخل الدوال.

## Stripe — اختياري
مخصص للمشتري لي عندو حساب Stripe (بلد مدعوم). Stripe ما يقبلش الدينار، فالمبلغ يتحول بسعر صرف تكتبو في الإعدادات.

    supabase functions deploy pay-webhook-stripe --no-verify-jwt

1. لوحة التحكم ← الإعدادات ← الدفع الإلكتروني ← اختار Stripe، اكتب العملة وسعر الصرف.
2. في Stripe: Developers ← Webhooks ← زيد `https://<project>.supabase.co/functions/v1/pay-webhook-stripe` وحدث `checkout.session.completed` (و`checkout.session.async_payment_succeeded`).
3. انسخ `whsec_...` والمفتاح السري `sk_...` وحطهم في نفس البطاقة (يُحفظان سرّيا ولا يُقرآن).
4. Google Pay يظهر تلقائيا في صفحة الدفع للأجهزة المدعومة بعد تفعيله في Stripe Dashboard ← Payment methods.

`pay-create` نفسها تخدم Chargily وStripe حسب الإعداد، فأعد نشرها بعد هذا التحديث.

## capi + feed (التسويق)
| الدالة | الوظيفة |
|---|---|
| `capi` | تحفظ مصدر الطلب (UTM) وترسل Purchase لـ Meta Conversions API من السيرفر (إذا Pixel ID + Access Token موجودين). تشتغل مرة لكل طلب. |
| `feed` | خلاصة منتجات XML (Facebook/Instagram/Google/TikTok) من قاعدة البيانات. الرابط يظهر في لوحة التحكم ← الإعدادات. |

    supabase functions deploy capi --no-verify-jwt
    supabase functions deploy feed --no-verify-jwt

Meta Pixel وTikTok Pixel يتدخلو من لوحة التحكم ← إعدادات المتجر. Access Token من بطاقة «تتبع الإعلانات». صور المعاينة لكل منتج في `og/` (تتولد بـ `make_og.js` من مجلد البناء).
