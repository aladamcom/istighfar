# استغفارات سيدي حسن البصري

تطبيق ويب تقدمي (PWA) عربي لقراءة ورد الاستغفار اليومي لأيام الأسبوع (وصية سيدي الشيخ عون القدومي)، مع الأذكار والمسبحة ومواقيت الصلاة واتجاه القبلة والإحصائيات ولوحة المتصدرين ولوحة تحكم الإدارة.

- **الرابط المباشر:** <https://aladamcom.github.io/istighfar/>
- **الاستضافة:** GitHub Pages (من فرع `main`)

## بنية المشروع

```text
├── index.html                  # الواجهة الرئيسية الخفيفة (مفصولة عن CSS وJS والأصول)
├── admin.html                  # لوحة تحكم الإدارة (محمية من الفهرسة noindex, nofollow)
├── manifest.json               # بيانات PWA مع أيقونة maskable لنظام Android
├── sw.js                       # Service Worker (v2): Network-First للـ HTML وCache-First للأصول الثابتة
├── robots.txt                  # توجيهات محركات البحث
├── sitemap.xml                 # خريطة الموقع لـ Google Search Console
├── icon-192.png                # أيقونة التطبيق 192x192
├── icon-512.png                # أيقونة التطبيق 512x512 (مضغوطة)
├── css/
│   └── styles.css              # جميع الأنماط مع مراجع الخطوط الخارجية ورابط التخطّي
├── js/
│   ├── data.js                 # بيانات الأوراد اليومية وأسماء الأيام ونصوص المشاركة
│   └── app.js                  # منطق التطبيق والمزامنة ومواقيت الصلاة والقبلة والإحصائيات
└── assets/
    ├── fonts/
    │   ├── cairo-arabic.woff2  # خط Cairo العربي (Variable)
    │   └── cairo-latin.woff2   # خط Cairo اللاتيني والأرقام
    └── img/
        ├── hero.webp           # صورة الشعار بصيغة WebP
        ├── hero.jpg            # نسخة احتياطية بصيغة JPEG
        └── icon-maskable-512.png # أيقونة maskable متوافقة مع Android
```

## بيانات Firebase (Firestore)

الموقع يعمل مباشرة مع Firebase (الإصدار `10.14.1`) باستخدام المجموعات التالية:

- `participants`: بيانات المشاركين والإحصائيات الشخصية وإعدادات المزامنة.
- `leaderboard`: قائمة المنافسة للمشاركين الذين فعّلوا ظهورهم اختيارياً.
- `replies`: ردود الإدارة على رسائل المشاركين.
- `site/content`: إعدادات الموقع العامة (مثل رسالة الترحيب، حالة لوحة المتصدرين، مقالات الشيخ).

> ملاحظة: عند تعديل ملفات `css/styles.css` أو `js/data.js` أو `js/app.js` مستقبلاً، ارفع رقم النسخة `?v=2` في `index.html` و`sw.js` واسم الكاش `CACHE` في `sw.js` ليحصل الزوار على التحديث فوراً.

## أبرز التحسينات المنفذة

- تقليص حجم `index.html` من **~1.69 MB** إلى **~148 KB** عبر فصل CSS وJS وبيانات الأوراد والخطوط والصورة الرئيسية.
- إزالة تكرار الخط العربي بصيغة Base64 (كان مكرراً داخل `<link rel="preload">` و`@font-face`).
- إصلاح قوس إغلاق `}` زائد في قاعدة `#view-home .locate-btn` داخل CSS.
- تحسين صورة الشعار (`WebP` مع بديل `JPEG`) وضغط `icon-512.png` من **150 KB** إلى **101 KB** وإضافة أيقونة `maskable`.
- ترقية `sw.js` إلى `istighfar-v2` لتخزين الأصول الثابتة المرقّمة بـ **Cache-First** وإبقاء `index.html` بـ **Network-First**.
- إضافة ذاكرة مؤقتة (3 دقائق) للوحة المتصدرين لتقليل قراءات Firestore، وتحويل حساب الترتيب من `O(n²)` إلى `O(n)`.
- دعم الوضع الداكن تلقائياً (`prefers-color-scheme: dark`) للزوار الجدد عند عدم وجود تفضيل محفوظ، وإضافة رابط تخطّي المحتوى (`skip-link`).
- إضافة `canonical` و`robots.txt` و`sitemap.xml`، وحماية `admin.html` بوسم `noindex, nofollow`.

## النسخة الاحتياطية والاسترجاع

قبل تنفيذ التعديلات تم إنشاء نقطة حفظ أصلية عند الالتزام `70cc2f9`:

- الفرع الاحتياطي: `backup/2026-12-31`
- الوسم الاحتياطي: `backup-2026-12-31`

للرجوع إلى النسخة الأصلية في أي وقت:

```bash
git checkout main
git reset --hard backup-2026-12-31
git push --force-with-lease origin main
```

## Google Search Console

بما أن الموقع مرتبط بـ **Google Search Console**، بعد دمج التعديلات على `main` يُنصح بما يلي:

1. التأكد من بقاء طريقة التحقق الأصلية فعّالة (لم يتم حذف أي ملف تحقق أو وسم `google-site-verification`).
2. إرسال خريطة الموقع من قسم **Sitemaps**: `sitemap.xml` (أو الرابط الكامل `https://aladamcom.github.io/istighfar/sitemap.xml`).
3. استخدام **URL Inspection** لفحص `https://aladamcom.github.io/istighfar/` والضغط على **Request Indexing**.
4. التأكد في لوحة **Indexing → Pages** أن `admin.html` مستبعد وغير مفهرس.