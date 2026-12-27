# Agent Hub — مرکز فرماندهی ایجنت‌ها

**Agent Hub PWA · Interactive multi-agent orchestration dashboard (v1.2.0)**

وب‌اپ تعاملی و نصب‌شدنی (PWA) برای ثبت درخواست‌ها، تقسیم موازی کار میان چند ایجنت، مشاهدهٔ نقشهٔ جریان ایجنت‌ها و همگام‌سازی اختیاری ابری با حساب Cloudflare خودتان. Agent Hub دادهٔ شخصی یا توکنی در سرور خودش ذخیره نمی‌کند و تمام تنظیمات آن به‌صورت محلی در مرورگر شما (LocalStorage) نگه داشته می‌شود.

## تازه در نسخهٔ v1.2.0

- **تم تاریک / روشن:** تغییر آنی تم با ذخیره در حافظهٔ محلی و پیش‌فرض بر اساس تنظیم سیستم
- **نقشهٔ تعاملی جریان ایجنت‌ها (SVG):** گره هاب مرکزی و گره هر ایجنت، با رنگ‌بندی آداپتور، نشانگر سرعت همگام‌سازی و پنل جزئیات با کپی پرامپت اتصال
- **کارت‌های موازی زیرتسک:** نمایش کنار هم با چیپ نقش (آداپتور)، پیل وضعیت (`queued` / `running` / `done`) و چیپ‌های انتساب (ایجنت + آداپتور)
- **۶ آداپتور قابل اتصال:** `http_queue`، `github_bridge`، `muse_bridge`، `telegram_bot`، `openai_api` و `manual_prompt`
- **انتخابگر سرعت همگام‌سازی:** `instant_webhook` (فوری)، `poll_5m` (هر ۵ دقیقه) و `poll_15m` (هر ۱۵ دقیقه)
- **همگام‌سازی ابری BYO Cloudflare:** Worker صفر‌وابستگی در پوشهٔ `cloudflare-sync/` (فقط با یک KV Namespace و توکن Bearer) + تب «ابری من» برای تست اتصال، ارسال/دریافت و پشتیبان‌گیری JSON

## دریافت فایل

آخرین نسخه را از صفحهٔ [Releases](https://github.com/rompetoto69/agent-hub/releases/latest) دانلود کنید:

- `Agent-Hub-v1.2.0-android.apk` — نسخهٔ اندروید (debug-signed؛ برای نصب، اجازهٔ «نصب از منابع ناشناس» لازم است)
- `Agent-Hub-v1.2.0-windows-portable.exe` — نسخهٔ پرتابل ویندوز (بدون امضای تجاری؛ در صورت هشدار SmartScreen: More info → Run anyway)
- `agent-hub-pwa-v1.2.0.zip` — شامل `README.md`، پوشهٔ `app/` و پوشهٔ `cloudflare-sync/`

## اجرا

### روش ۱: اجرای مستقیم

فایل `app/index.html` را در مرورگر باز کنید. برنامه به‌صورت کامل آفلاین کار می‌کند.

### روش ۲: انتشار روی GitHub Pages

در تنظیمات مخزن به بخش **Pages** بروید و منبع را روی شاخهٔ `main` و پوشهٔ `/ (root)` تنظیم کنید. سپس نشانی `https://rompetoto69.github.io/agent-hub/app/` را باز کنید.

### روش ۳: انتشار روی Cloudflare Pages

پروژه را به Cloudflare Pages متصل کنید و به‌عنوان پوشهٔ خروجی، `app` را انتخاب کنید.

## همگام‌سازی ابری با Cloudflare (BYO Cloud)

همگام‌سازی اختیاری است: در داشبورد Cloudflare خودتان (پلن رایگان کافی است) یک Worker از روی `cloudflare-sync/worker.js` بسازید، یک KV Namespace با نام `AGENT_HUB_KV` به آن متصل کنید و Secret با نام `SYNC_TOKEN` تعیین کنید. سپس در تب **ابری من** در اپ، نشانی Worker و توکن را وارد کرده و «تست اتصال» را بزنید. راهنمای گام‌به‌گام و جدول API در [`cloudflare-sync/README.md`](cloudflare-sync/README.md) آمده است.

## ساختار پروژه

```text
agent-hub/
├── app/
│   ├── index.html
│   ├── manifest.webmanifest
│   ├── sw.js
│   └── icon.svg
├── cloudflare-sync/
│   ├── worker.js
│   ├── wrangler.toml.example
│   └── README.md
├── electron/
├── .github/workflows/
├── package.json
├── capacitor.config.json
└── README.md
```

## نکتهٔ امنیتی

این برنامه هیچ کلید API، توکن، ایمیل یا شناسهٔ تلگرامی را در خود ذخیره نمی‌کند. نشانی‌ها و تنظیمات دلخواه شما فقط در مرورگر خودتان ذخیره می‌شوند؛ برای کلیدهای حساس از متغیرهای محیطی یا مدیر رمز استفاده کنید. در همگام‌سازی ابری نیز داده‌ها فقط در KV حساب Cloudflare خودتان نگه داشته می‌شوند و توکن `SYNC_TOKEN` فقط به‌صورت Secret در Cloudflare قرار می‌گیرد.

## نسخه

نسخهٔ `v1.2.0` — منتشرشده در ۲۸ دسامبر ۲۰۲۶
