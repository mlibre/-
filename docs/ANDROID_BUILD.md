# راهنمای ساخت APK اندروید — اپلیکیشن «داستان‌های پیامبران»

این پروژه به شکل یک اپلیکیشن اندروید آفلاین (با Capacitor 7) آماده شده است.

## ۱. امضای دائمی (Release Keystore)
کلید امضای دائمی (RSA-4096، قالب `PKCS12`، اعتبار ۳۰ سال) **در Git ذخیره نمی‌شود** (پوشهٔ `android-signing/` در `.gitignore` قرار دارد تا کلید خصوصی هیچ‌وقت روی GitHub منتشر نشود). بنابراین بعد از `git pull` روی سیستم خودتان این پوشه را نخواهید دید:

- فایل کلید: `android-signing/prophets-release.p12`
- فایل Base64 برای GitHub Secrets: `android-signing/prophets-release.p12.base64.txt`
- مشخصات و اثرانگشت: `android-signing/CREDENTIALS.txt`

> **مهم:** حتماً از پوشهٔ `android-signing/` در جای امن نسخهٔ پشتیبان نگه دارید. اگر این کلید گم شود، دیگر نمی‌توانید آپدیت جدید روی نسخهٔ نصب‌شدهٔ اپلیکیشن منتشر کنید.

اگر روی سیستم خودتان این فایل را ندارید و هنوز نسخهٔ نهاییِ امضاشده را منتشر نکرده‌اید، بهترین و امن‌ترین کار این است که کلید دائمی را مستقیم روی کامپیوتر خودتان بسازید:
```bash
bash scripts/generate-android-keystore.sh android-signing
```

## ۲. ساخت خودکار APK با GitHub Actions و انتشار در Releases
فایل workflow در مسیر `.github/workflows/android-apk.yml` ساخته شده است و با هر `push` به شاخهٔ `main` یا `master` (با Java 21 و Node 22) اجرا می‌شود و خروجی `.apk` را هم در بخش **GitHub Releases** (به‌صورت خودکار با نسخهٔ خوانده‌شده از `package.json`، مثل `v1.1.1`) و هم در بخش **Artifacts** قرار می‌دهد.

برای امضای دائمیِ Release APK، این ۴ مورد را در **GitHub Repository → Settings → Secrets and variables → Actions** اضافه کنید:

| نام Secret | مقدار |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | محتوای کامل یک‌خطی فایل `android-signing/prophets-release.p12.base64.txt` |
| `ANDROID_KEYSTORE_PASSWORD` | رمز موجود در `android-signing/CREDENTIALS.txt` |
| `ANDROID_KEY_ALIAS` | `prophets-release` |
| `ANDROID_KEY_PASSWORD` | همان رمز موجود در `android-signing/CREDENTIALS.txt` |

اگر این Secretها هنوز تنظیم نشده باشند، GitHub Actions به صورت خودکار یک نسخهٔ `debug.apk` قابل‌نصب برای تست می‌سازد و هشدار یادآوری نمایش می‌دهد.

## ۳. فایل‌های آفلاین (بدون نیاز به اینترنت پس از نصب)
- **تصاویر:** هر ۱۰ نقاشی فصل‌های داستان حضرت عیسی پسرِ مریم (به‌همراه تصویر جلد) درون بستهٔ نصب (`dist/assets/`) قرار دارند.
- **فونت‌ها:** هر ۱۴ فایل فونت `Vazirmatn` و `Amiri` در `public/fonts/` و `public/fonts.css` ذخیره شده‌اند.
- **صوت گوینده (۳ گویندهٔ قابل انتخاب در تنظیمات اپلیکیشن):**
  - **صدای خانم راوی (ElevenLabs — پیش‌فرض):** هر ۱۰ فصل (`s2` تا `s11`) کاملاً آفلاین در `public/audio/isa/elevenlabs-female/` با اصلاح تلفظ «بِ» ذخیره شده‌اند. *(پس از خطی‌شدن ترتیب داستان، فقط دو فصل `s2` و `s5` در صورت باز بودن سهمیه باید دوباره ضبط شوند.)*
  - **صدای آقای راوی (ElevenLabs):** هر ۱۰ فصل (`s2` تا `s11`) آفلاین در `public/audio/isa/elevenlabs/` ذخیره شده‌اند.
  - **صدای گویندهٔ فارسی (Gemini):** ۸ فصل (`s2` تا `s9`) آفلاین در `public/audio/isa/gemini/` ذخیره شده‌اند. دو فصل آخر (`s10` و `s11`) را می‌توانید پس از ریست شدن سهمیهٔ روزانهٔ Gemini با `node scripts/fetch-missing-audio.mjs` تکمیل کنید.

## ۴. اضافه کردن داستان پیامبران بعدی
ساختار فهرست داستان‌ها در `src/story/catalog.ts` آماده است. برای افزودن داستان جدید (مثل حضرت یونس، حضرت نوح یا حضرت یوسف)، کافی است فصل‌ها، نقاشی‌ها و فایل‌های صوتی آفلاین آن را اضافه کنید و وضعیتش را از `coming_soon` به `ready` تغییر دهید.
