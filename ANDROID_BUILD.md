# راهنمای ساخت APK اندروید — اپلیکیشن «داستان‌های پیامبران»

این پروژه به شکل یک اپلیکیشن اندروید آفلاین (با Capacitor 7) آماده شده است.

## ۱. امضای دائمی (Release Keystore)
کلید امضای دائمی (RSA-4096، قالب `PKCS12`، اعتبار ۳۰ سال) در مسیر زیر ساخته شده و **در Git ذخیره نمی‌شود** (در `.gitignore` قرار دارد):

- فایل کلید: `android-signing/prophets-release.p12`
- فایل Base64 برای GitHub Secrets: `android-signing/prophets-release.p12.base64.txt`
- مشخصات و اثرانگشت: `android-signing/CREDENTIALS.txt`

> **مهم:** حتماً از پوشهٔ `android-signing/` در جای امن نسخهٔ پشتیبان نگه دارید. اگر این کلید گم شود، دیگر نمی‌توانید آپدیت جدید روی نسخهٔ نصب‌شدهٔ اپلیکیشن منتشر کنید.

برای ساخت مجدد کلید در آینده:
```bash
bash scripts/generate-android-keystore.sh android-signing
```

## ۲. ساخت خودکار APK با GitHub Actions
فایل workflow در مسیر `.github/workflows/android-apk.yml` ساخته شده است و با هر `push` به شاخهٔ `main` یا `master` اجرا می‌شود و خروجی `.apk` را در بخش **Artifacts** قرار می‌دهد.

برای امضای دائمیِ Release APK، این ۴ مورد را در **GitHub Repository → Settings → Secrets and variables → Actions** اضافه کنید:

| نام Secret | مقدار |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | محتوای کامل یک‌خطی فایل `android-signing/prophets-release.p12.base64.txt` |
| `ANDROID_KEYSTORE_PASSWORD` | رمز موجود در `android-signing/CREDENTIALS.txt` |
| `ANDROID_KEY_ALIAS` | `prophets-release` |
| `ANDROID_KEY_PASSWORD` | همان رمز موجود در `android-signing/CREDENTIALS.txt` |

اگر این Secretها هنوز تنظیم نشده باشند، GitHub Actions به صورت خودکار یک نسخهٔ `debug.apk` قابل‌نصب برای تست می‌سازد و هشدار یادآوری نمایش می‌دهد.

## ۳. فایل‌های آفلاین (بدون نیاز به اینترنت پس از نصب)
- **تصاویر:** هر ۱۱ نقاشی داستان حضرت عیسی پسرِ مریم درون بستهٔ نصب (`dist/assets/`) قرار دارند.
- **فونت‌ها:** هر ۱۴ فایل فونت `Vazirmatn` و `Amiri` در `public/fonts/` و `public/fonts.css` ذخیره شده‌اند.
- **صوت گوینده:** فصل‌های `s1` تا `s9` به شکل MP3 فشرده و شفاف در `public/audio/isa/` قرار دارند.
  - دو فصل باقی‌مانده (`s10` و `s11`) به دلیل محدودیت روزانهٔ سرویس رایگان TTS (۱۰ درخواست در روز) هنوز دانلود نشده‌اند. پس از ریست شدن سهمیه، با اجرای این دستور روی سرور محلی کامل می‌شوند:
  ```bash
  node scripts/fetch-missing-audio.mjs
  ```
  و سپس در `src/story/narrator.ts`، `'s10'` و `'s11'` را به `BUNDLED_OFFLINE_CHAPTERS` اضافه کنید و در `src/story/catalog.ts` متن وضعیت آفلاین را به «کاملاً آفلاین (هر ۱۱ فصل)» تغییر دهید.

## ۴. اضافه کردن داستان پیامبران بعدی
ساختار فهرست داستان‌ها در `src/story/catalog.ts` آماده است. برای افزودن داستان جدید (مثل حضرت یونس، حضرت نوح یا حضرت یوسف)، کافی است فصل‌ها، نقاشی‌ها و فایل‌های صوتی آفلاین آن را اضافه کنید و وضعیتش را از `coming_soon` به `ready` تغییر دهید.
