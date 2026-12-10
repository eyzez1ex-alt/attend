# دليل ربط RU here? بـ Firebase SQL Connect وPostgreSQL

هذا المشروع يستخدم Firebase Authentication لتسجيل الدخول، وFirebase SQL Connect كواجهة آمنة لـ Cloud SQL for PostgreSQL، وCloud Functions للمهام التي يجب تنفيذها بصلاحيات موثوقة. لا يوجد Firestore ولا بيانات تجريبية.

## أين يوجد الكود؟

- `dataconnect/schema/schema.gql`: تعريف الجداول والحقول والفهارس في PostgreSQL.
- `dataconnect/connector/queries.gql`: قراءات البيانات وشروط من يستطيع قراءتها.
- `dataconnect/connector/mutations.gql`: الإضافة والتعديل والحذف وتسجيل الحضور والانصراف والتحقق من نطاق 600 متر.
- `src/services/firebase.ts`: تهيئة Firebase Authentication وSQL Connect وFunctions وStorage في المتصفح.
- `src/services/sqlConnect.ts`: قائمة العمليات المسموح بها واستدعاء SDK المتولد.
- `src/services/api.ts`: واجهة TypeScript التي تستخدمها صفحات التطبيق لقراءة البيانات وكتابتها.
- `functions/index.js`: منح وسحب صلاحية المشرفين وتعيين وصول الموظفين وإنشاء تقرير شهري.
- `storage.rules`: قصر تنزيل ملفات التقارير على مالك النظام والمشرفين المصرح لهم.

## الجداول

| الجدول | الاستخدام |
| --- | --- |
| `employees` | ملف الموظف، ورمز مكوّن من 5 أرقام، وربط اختياري بحساب Firebase. |
| `devices` | حالة الجهاز المسجل للموظف ومعلومات آخر ظهور. |
| `attendances` | سجل يومي واحد للموظف، مع وقتي الحضور والانصراف ومعلومات GPS والحالة. |
| `vacations` | طلبات الإجازات وحالتها وملاحظات القرار. |
| `official_holidays` | العطلات المصرية التي يضيفها المدير أو مصدر رسمي؛ لا توجد تواريخ مخترعة أو مسجلة مسبقًا. |
| `weekly_holiday_rules` | أيام العطلة الأسبوعية التي يحددها المدير. |
| `work_locations` | مركز موقع العمل؛ نصف القطر مثبت في عمليات قاعدة البيانات عند 600 متر. |
| `moderator_access` | سجل منح صلاحيات المشرفين وسحبها. |
| `admin_logs` | سجل تعديلات الإدارة والحذف. |
| `monthly_reports` | بيانات أرشيف تقارير الحضور الشهرية القابلة للتنزيل. |

لا يُحتسب يوم حضور مكتمل إلا عند وجود وقتي الدخول والخروج. الغياب يُستنتج لأيام العمل المغلقة فقط، مع استبعاد العطلات الأسبوعية والرسمية والإجازات المعتمدة. لا تُنشأ سجلات غياب وهمية في قاعدة البيانات.

## الصلاحيات

- المالك الوحيد هو البريد الموثق `yusufgibrel3@gmail.com`، ويُفحص داخل قواعد SQL Connect وCloud Functions.
- المالك وحده يستطيع منح أو سحب صلاحية المشرف. لا تعرض واجهة الموظف صفحات أو أدوات الإدارة.
- حساب الموظف يحتاج حساب Firebase موثقًا مرتبطًا بملفه ورمز الموظف ذي الخمسة أرقام.
- زر الحضور يعرض حالة GPS للمستخدم، لكن الموقع الذي يرسله المتصفح يمكن تزويره؛ لذلك يجب اعتماد تحقق خادمي إضافي قبل استخدامه لأغراض أمنية أو قانونية. عمليات PostgreSQL الحالية تفحص المسافة من الإحداثيات المرسلة مقابل النطاق الثابت 600 متر.
- لا تضع كلمات مرور أو مفاتيح حساب خدمة في ملفات `VITE_*`. إعداد الويب ومعرّف API للمتصفح ليسا بديلًا عن قواعد الصلاحيات.

## الإعداد والنشر لأول مرة

نفّذ الخطوات من مجلد المشروع:

```powershell
cd C:\Users\yusuf\OneDrive\Desktop\attendNCE
```

1. سجّل Firebase CLI بحساب Google الذي يملك صلاحية إدارة مشروع `attend-d21ae`. الحساب المسجل حاليًا في هذه البيئة هو `gebrobankai@gmail.com` ولا يرى هذا المشروع. إذا كان `eyzez1@gmail.com` هو الحساب المصرح له، أضفه ثم اختره يدويًا:

   ```powershell
   firebase login:add eyzez1@gmail.com
   firebase login:use eyzez1@gmail.com
   firebase projects:list
   ```

   أكمل شاشة موافقة Google بنفسك. لا ترسل كلمة مرور أو رمز تحقق في المحادثة. تابع فقط عندما يظهر `attend-d21ae` في قائمة المشاريع.

2. في Firebase Console للمشروع الصحيح، فعّل تسجيل الدخول بالبريد وكلمة المرور، وتأكد من توثيق حساب المالك. جهّز Cloud Storage. أنشئ خدمة SQL Connect حسب `dataconnect/dataconnect.yaml`: الخدمة `attendance`، المنطقة `us-central1`، قاعدة PostgreSQL باسم `attend`، وCloud SQL instance بالمعرّف `attend-d21ae-db`. قد يطلب Cloud SQL والوظائف المجدولة تفعيل الفوترة.

3. ولّد SDK وراجع ترحيل المخطط قبل تطبيقه:

   ```powershell
   firebase use attend-d21ae
   firebase dataconnect:sdk:generate
   firebase dataconnect:sql:migrate
   ```

   راجع خطة الترحيل قبل الموافقة. وضع المخطط `COMPATIBLE` مصمم لتجنب حذف الجداول أو الأعمدة الموجودة تلقائيًا.

4. ثبّت حزم الوظائف وانشر SQL Connect والوظائف وقواعد Storage:

   ```powershell
   npm --prefix functions install
   firebase deploy --only dataconnect,functions,storage
   ```

5. في إعدادات Vercel أضف قيم `.env.example` الصحيحة للمشروع نفسه، من دون علامات اقتباس أو مسافات زائدة، ثم أعد النشر. القيم الموجودة في `.env.local` خاصة بالتطوير المحلي ولا تُرفع إلى Git.

## التشغيل المحلي

بعد إعداد `.env.local`، شغّل الواجهة:

```powershell
npm install
npm run dev
```

ولتشغيل محاكيات Firebase محليًا، اضبط `VITE_FIREBASE_EMULATOR=true` و`VITE_DATACONNECT_EMULATOR=true` في `.env.local`، ثم افتح نافذتين للطرفية:

```powershell
firebase emulators:start --only auth,dataconnect,functions,storage
```

```powershell
npm run dev
```

المحاكي يبدأ بقاعدة فارغة. لا تستخدم حسابات المحاكي كحسابات إنتاج.

## طريقة تحديث قاعدة البيانات لاحقًا

### إضافة حقل أو جدول

1. عدّل `dataconnect/schema/schema.gql`.
2. أضف أو حدّث العملية المناسبة في `queries.gql` أو `mutations.gql` مع شرط صلاحية مناسب.
3. حدّث الاستدعاء في `src/services/sqlConnect.ts` وواجهة TypeScript في `src/services/api.ts` عند الحاجة.
4. نفّذ `firebase dataconnect:sdk:generate` ثم راجع `firebase dataconnect:sql:migrate`.
5. خذ نسخة احتياطية من الإنتاج وراجع الترحيل، ثم انشر `firebase deploy --only dataconnect`.

### إضافة أو تعديل أو حذف سجل

استخدم الشاشة الإدارية المناسبة؛ العمليات تستدعي mutations وتتحقق من الدور وتسجل التغييرات المهمة. حذف موظف يحتفظ بسجلات الحضور والإجازات التاريخية كنسخ بيانات مستقلة. حذف الإجازات والعطلات يتطلب تأكيدًا من الواجهة.

### حذف جدول أو عمود

هذا تغيير هدّام مختلف عن حذف سجل من الشاشة. لا تنفذ `DROP TABLE` أو `DROP COLUMN` مباشرة على الإنتاج. خذ نسخة احتياطية، افحص اعتماد الواجهة والوظائف، واكتب ترحيلًا صريحًا واختبره على نسخة غير إنتاجية أولًا. لا يطبق إعداد `COMPATIBLE` إسقاطات المخطط تلقائيًا.

## التقارير الشهرية

تُجدول Cloud Function لإنشاء CSV للشهر السابق في اليوم الأول من كل شهر الساعة 06:00 بتوقيت القاهرة. يحفظ الملف في Storage الخاص وتظهر بياناته في صفحة التقارير للمخولين. التنزيل داخل التطبيق؛ لا يوجد إرسال بريد تلقائي.

## حدود ما تم نشره

مصدر الكود والمخطط والوظائف جاهز محليًا، وبناء الواجهة ناجح. لم يُنشر على Firebase بعد لأن جلسة CLI الحالية لا تملك حق الوصول إلى `attend-d21ae`. يلزم تبديل الحساب أو منح الحساب الحالي صلاحية على المشروع ثم تنفيذ خطوات النشر أعلاه.
