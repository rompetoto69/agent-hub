# Agent Hub — Cloudflare Sync (نسخهٔ 1.2.0)

همگام‌سازی اختیاری و ابری **Agent Hub** با حساب رایگان Cloudflare خودت (BYO Cloud). این Worker صفر وابستگی دارد، فقط از یک KV Namespace با نام `AGENT_HUB_KV` استفاده می‌کند و با توکن Bearer محافظت می‌شود.

> همهٔ داده‌ها (ایجنت‌ها، تسک‌ها، تم و تنظیمات) به‌صورت JSON در KV حساب خودت ذخیره می‌شود. Agent Hub هیچ سرور واسطی ندارد و اطلاعات به هیچ جای دیگری فرستاده نمی‌شود.

## راه‌اندازی در ۳ مرحله

### مرحلهٔ ۱ — ساخت Worker
1. وارد داشبورد [Cloudflare](https://dash.cloudflare.com/) شو (پلن رایگان کافی است).
2. از منوی **Workers & Pages** → **Create** → **Create Worker** یک Worker جدید بساز (مثلاً با نام `agent-hub-sync`).
3. کد داخل فایل `worker.js` را کامل کپی کن و در ادیتور Worker جای‌گذاری کن (یا از دکمهٔ «کپی کد Worker آماده» در بخش «ابری من» اپ استفاده کن)، سپس **Deploy** را بزن.

### مرحلهٔ ۲ — ساخت KV و اتصال به Worker
1. در داشبورد Cloudflare به بخش **Storage & Databases** → **KV** برو و یک Namespace جدید بساز (مثلاً `AGENT_HUB_KV`).
2. به Worker خود برگرد و در **Settings** → **Bindings** → **Add** → **KV namespace** گزینهٔ Binding را دقیقاً `AGENT_HUB_KV` قرار بده و Namespace ساخته‌شده را انتخاب کن.
3. ذخیره و دوباره Deploy کن.

### مرحلهٔ ۳ — ساخت توکن و اتصال از اپ
1. در Worker → **Settings** → **Variables and Secrets** → **Add** یک Secret با نام `SYNC_TOKEN` و مقداری طولانی و تصادفی بساز (مثلاً ۳۲ کاراکتر تصادفی).
2. در Agent Hub به بخش **ابری من** برو و دو مقدار را وارد کن:
   - **Worker URL**: مثل `https://agent-hub-sync.<your-subdomain>.workers.dev`
   - **Bearer Token**: همان مقدار `SYNC_TOKEN`
3. دکمهٔ **تست اتصال** را بزن. بعد از پیام موفقیت، با **ارسال به ابر (Push)** داده‌ها را ذخیره کن و در دستگاه‌های دیگر با **دریافت از ابر (Pull)** بازیابی کن.

> نکته: اگر از Wrangler استفاده می‌کنی، فایل `wrangler.toml.example` را به `wrangler.toml` کپی کن، شناسهٔ KV را جای‌گذاری کن و بعد این دو فرمان را بزن:
> ```bash
> npx wrangler secret put SYNC_TOKEN
> npx wrangler deploy
> ```

## API

| متد و مسیر | احراز هویت | توضیح |
|---|---|---|
| `GET /health` | ندارد | پاسخ: `{ "ok": true, "service": "agent-hub-sync", "version": "1.2.0" }` |
| `GET /state` | `Authorization: Bearer <SYNC_TOKEN>` | بازگرداندن آخرین JSON ذخیره‌شده (در صورت نبود داده: `404` با `{"ok":false,"error":"no_state"}`) |
| `PUT /state` | `Authorization: Bearer <SYNC_TOKEN>` | اعتبارسنجی JSON (حداکثر ۵۱۲ کیلوبایت)، افزودن `updated_at` و ذخیره در KV |
| `OPTIONS *` | ندارد | پاسخ CORS برای درخواست‌های مرورگر/PWA |

نمونهٔ پاسخ موفق `PUT /state`:

```json
{ "ok": true, "updated_at": "2026-12-28T00:00:00.000Z", "bytes": 1234 }
```

## امنیت و نکات

- توکن `SYNC_TOKEN` فقط به‌صورت Secret در Cloudflare نگه داشته می‌شود؛ در کد یا فایل‌های اپ ذخیره نشده است.
- در خود اپ، نشانی Worker و توکن فقط در `localStorage` همان دستگاه ذخیره می‌شود و صرفاً به Worker خودت ارسال می‌شود.
- `GET /state` و `PUT /state` بدون توکن صحیح به پاسخ `401` می‌رسند. اگر `SYNC_TOKEN` تنظیم نشده باشد، پاسخ `500` با `sync_token_not_configured` برمی‌گردد.
- اگر می‌خواهی فقط از یک دامنهٔ مشخص (مثلاً GitHub Pages خودت) درخواست بپذیرد، متغیر `ALLOWED_ORIGIN` را تنظیم کن.
- محدودیت حجم هر ذخیره‌سازی ۵۱۲ کیلوبایت است؛ برای صدها تسک و ایجنت کافی است.
