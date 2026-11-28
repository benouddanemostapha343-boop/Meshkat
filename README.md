# بصمة مشكاة | Basmat Mishkat

تطبيق تربوي شبابي جزائري باتجاه RTL، مبني بـ **React Native وExpo وTypeScript**، وشعاره «من المعرفة إلى الممارسة». يجمع بين ألعاب المواقف والمهارات، ممارسات يومية مع تأمل اختياري/مطلوب حسب المهمة، مسارات معرفة جزائرية، ونظام نقاط أثر وأوسمة بتصميم أخضر زمردي وذهبي وكريمي.

> **الحالة الحالية:** هذا إصدار MVP يعمل محلياً افتراضياً. لا يتطلب Backend، ولا يدّعي تشغيل Supabase أو مصادقة حقيقية ما لم تُضبط بيانات الاعتماد ومخطط قاعدة البيانات أدناه. الحساب المحلي ليس نظام هوية آمنًا؛ التقدّم محفوظ في AsyncStorage على الجهاز.

## المتطلبات

- Node.js إصدار 20 أو أحدث وnpm.
- Expo Go على جهاز iOS/Android للاختبار، أو محاكي مثبت.

## التشغيل

```bash
npm install
npm start
```

امسح رمز QR في Expo Go، أو استخدم `npm run android` أو `npm run ios`. التجربة مصممة للهاتف.

## التحقق

```bash
npm run typecheck
npm test
```

## التشغيل المحلي وسلوك التقدّم

- عند ترك متغيرات Supabase فارغة، يستخدم التطبيق مزوّد AsyncStorage محلياً؛ لا توجد مزامنة بين الأجهزة.
- عمليات النتائج والممارسات اليومية تمر عبر واجهة `ProgressProvider`. في الوضع المحلي تُحتسب النتيجة من محتوى اللعبة المعروف، وتُحفظ نقاط الأثر والمستوى والأوسمة والمواظبة على الجهاز.
- في وضع Supabase، يرسل التطبيق الإجابات إلى دوال قاعدة البيانات (`submit_game_score` و`complete_mission`). على الخادم تُقارن الإجابات بمفاتيح لا يستطيع العميل قراءتها، ويُحسب التقدّم ويُحفظ هناك؛ لا يُعدّ مجموع النقاط المرسل من الواجهة مصدراً موثوقاً.
- شاشة الإدارة ومعاينة الإشعارات ثابتة ومحلية؛ لا توجد صلاحيات إدارة أو إرسال إشعارات نظام فعلية في هذا الـMVP.

## تهيئة Supabase (اختياري)

1. أنشئ مشروع Supabase وفعّل مزوّد **Anonymous sign-ins** إذا رغبت في دعم وضع الضيف أثناء استخدام Backend.
2. نفّذ `supabase/schema.sql` في SQL Editor. ينشئ الجدول وسياسات القراءة ومفاتيح الإجابات المخفية ودوال RPC التي تتحقق من النتائج والمهام.
3. أضف متغيرات المشروع إلى ملف `.env` في جذر المشروع:

   ```dotenv
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
   ```

4. أعد تشغيل Expo بعد تغيير المتغيرات. لا تضع `service_role` أو أي سرّ إداري داخل تطبيق الهاتف.

إضافة بيانات الاعتماد وحدها لا تكفي: الدوال ومخطط SQL مطلوبان كي تعمل عمليات اللعب والمزامنة. يحتفظ Supabase بالمصادقة محلياً عبر AsyncStorage، بينما تبقى مفاتيح التصحيح على الخادم داخل `game_answer_keys`. مكافأة تحدّي اليوم تُصرف مرة واحدة يومياً على الخادم. عدّل بذور المفاتيح والمحتوى معاً عند تحديث الألعاب، واختبر سياسات RLS في مشروع تجريبي قبل النشر.

## البنية

```text
App.tsx
src/
  components/       عناصر واجهة عربية قابلة لإعادة الاستخدام
  context/          حالة التقدّم المشتركة
  data/             محتوى الألعاب والمسارات والمهمات
  screens/          التنقل والشاشات والألعاب
  services/         واجهة المزوّد ومزوّدا AsyncStorage/Supabase
  __tests__/        اختبارات حساب التقدّم المحلي
supabase/schema.sql مخطط وسياسات ودوال RPC للخادم
```

---

# Basmat Mishkat

An Arabic, right-to-left learning app built with **React Native, Expo, and TypeScript**. The MVP is a youth education initiative for Algeria, branded around “From knowledge to practice.” It includes a branded dashboard, seven learning areas, six interactive play modes (situational decisions, timed multiple choice, matching, ordering, true/false, and memory), daily real-life practices with reflections, and an emerald/gold/cream visual system.

> **Current status:** This is a working local-first MVP. It does not claim that Supabase or real authentication is active unless credentials and the database schema below are configured. Local accounts are not secure authentication; progress is stored on-device in AsyncStorage.

## Requirements and run

- Node.js 20+ and npm.
- Expo Go on iOS/Android, or an installed simulator.

```bash
npm install
npm start
```

Scan the QR code in Expo Go, or run `npm run android` / `npm run ios`. The experience is designed for phones.

## Checks

```bash
npm run typecheck
npm test
```

## Persistence and score trust

With Supabase variables unset, an AsyncStorage provider persists progress only on the current device. Score submission, missions, and daily practices use a provider interface. In the Supabase configuration, answer keys are stored in a server-only table and RPC functions validate answers and calculate progress; client-computed totals are not treated as authoritative. The admin preview and notifications are local UI only—there is no admin authorization or OS push delivery in this MVP.

## Optional Supabase setup

1. Create a Supabase project. Enable **Anonymous sign-ins** if guest sessions should use Supabase.
2. Run `supabase/schema.sql` in the SQL Editor. It creates the progress table, read policy, private answer keys, and score/mission/preference RPC functions.
3. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
4. Restart Expo. Never put the `service_role` key or another admin secret in a mobile app.

Credentials alone do not make the backend operational: the supplied schema and RPCs are required for progress updates. Keep answer keys synchronized with game content and test RLS in a non-production project before release.
Supabase Auth sessions persist on-device through AsyncStorage. The daily challenge reward is limited to one award per day by the server RPC; this does not make the local-only provider tamper-proof.
