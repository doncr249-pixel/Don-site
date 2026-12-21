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
