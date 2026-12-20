# تفعيل قاعدة البيانات (Supabase)

1. افتح supabase.com وادخل بحساب (مجاني)، ثم **New project**.
2. من **SQL Editor** الصق محتوى `schema.sql` كله واضغط **Run**.
3. من **Authentication ← Users ← Add user** دير حساب المدير (إيميل وكلمة سر قوية).
4. من **Authentication ← Sign In / Providers** عطّل **Allow new users to sign up** (مهم للأمان).
5. من **Project Settings ← API** انسخ **Project URL** و **anon public key** وحطهم في `site.js`:
   `supabaseUrl` و `supabaseKey`. المفتاح anon معد ليكون عام، لا تحط أبدا مفتاح `service_role`.
6. لوحة التحكم: `/admin.html`.
7. إشعار تلغرام (اختياري): الصق `telegram.sql` في SQL Editor مرة وحدة، ثم حط التوكن و Chat ID من لوحة التحكم ← الإعدادات.

بعد التفعيل، المدير يتحكم من `/admin.html` في: واتساب، الهاتف، رابط الدفع، التوصيل، Google Analytics، Meta Pixel، روابط التواصل، التلغرام، وصور المنتجات. الشيء الوحيد في الكود هو `supabaseUrl` و `supabaseKey` (مرة وحدة).

## رفع صور المنتجات
`schema.sql` ينشئ مجلد الصور `product-images` تلقائيا. من لوحة التحكم ← المنتجات ← "رفع صورة" (تتضغط تلقائيا قبل الرفع)، ثم احفظ.

## تغيير اسم المتجر
- مباشرة: لوحة التحكم ← الإعدادات ← اسم المتجر (يتبدل في النصوص الظاهرة).
- للقوقل والذكاء الاصطناعي (الصفحات الثابتة): `python3 tools/rebrand.py "الاسم الجديد" "https://دومينك/"` ثم ارفع التغييرات. صورة `og.png` تتبدل بيدك.
