# تفعيل قاعدة البيانات (Supabase)

1. افتح supabase.com وادخل بحساب (مجاني)، ثم **New project**.
2. من **SQL Editor** الصق محتوى `schema.sql` كله واضغط **Run**.
3. من **Authentication ← Users ← Add user** دير حساب المدير (إيميل وكلمة سر قوية).
4. من **Authentication ← Sign In / Providers** عطّل **Allow new users to sign up** (مهم للأمان).
5. من **Project Settings ← API** انسخ **Project URL** و **anon public key** وحطهم في `site.js`:
   `supabaseUrl` و `supabaseKey`. المفتاح anon معد ليكون عام، لا تحط أبدا مفتاح `service_role`.
6. لوحة التحكم: `/admin.html`.
7. إشعار تلغرام (اختياري): عدّل `telegram.sql` والصقو في SQL Editor.
