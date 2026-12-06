# JeansProp (`jeansprop.com`) — ขายส่งกางเกงยีนส์ 100% Cloudflare Stack

แพลตฟอร์มขายส่งกางเกงยีนส์แบบ **Fully SEO (Dec 2026)**, **Best Performance (Zero-CLS / Edge SSR)** และ **Automated Source Pipeline** บน Cloudflare Services ทั้งหมด 100%

## สถาปัตยกรรม Cloudflare Services
- **Cloudflare Workers + Workers Static Assets**: SSR HTML5 (Hono) + 301 Legacy Redirect Engine + Edge 404 Link Radar + Dynamic Sitemaps / `robots.txt` / `llms.txt`
- **Cloudflare D1 (`jeansprop-db`)**: แคตตาล็อกสินค้า, หมวดหมู่ SEO, บทความ, รีวิว, ใบขอราคาส่ง (`inquiries`), ตาราง 301 Redirect (`legacy_redirects`), 404 Radar (`legacy_hits`), ฟีดต้นทาง (`feed_sources`) และบันทึก AI Filter (`ingestion_logs`)
- **Cloudflare R2 (`jeansprop-media` → `cdn.jeansprop.com`)**: เก็บภาพสตูดิโอ WebP หลายขนาด + สำรองภาพเก่าสะอาดจาก Google Business Archive
- **Cloudflare KV (`jeansprop-seo-cache`)**: Rate Limiting ป้องกันสแปม & SEO Cache
- **Cloudflare Workers AI**:
  - `@cf/meta/llama-4-scout-17b-16e-instruct` — ตรวจคัดกรองภาพจาก Shopee/Lazada แบบเข้มงวด (**คัดทิ้งทันทีหากมีตัวหนังสือแปะ สติกเกอร์ ลายน้ำ หรือคอลลาจ**)
  - `@cf/black-forest-labs/flux-1-schnell` — สร้างภาพสตูดิโอเดนิมใหม่สะอาดน่าซื้อเก็บลง R2 อัตโนมัติ
  - `@cf/aisingapore/gemma-sea-lion-v4-27b-it` — เขียนคำอธิบายสินค้าขายส่ง (ไม่แสดงราคา) และบทความ SEO ภาษาไทย
- **Cloudflare Turnstile + Cloudflare Email Routing (`LEAD_EMAIL`)**: ปกป้องฟอร์มขอใบเสนอราคาขายส่งและยิงลีดตรงเข้า `k.wonglomnil@hotmail.com` โดยไม่เปิดเผยเบอร์โทร/LINE ส่วนตัว
- **Cloudflare Cron Triggers**:
  - `0 */6 * * *` — ดึงฟีด Shopee/Lazada อัตโนมัติ → คัดกรองรูปติดตัวหนังสือ → Gen ภาพใหม่ → เผยแพร่ + Ping IndexNow
  - `0 2 * * 2,5` — เผยแพร่บทความ SEO ขายส่งกางเกงยีนส์อัตโนมัติ

## คำสั่งพัฒนาและตั้งค่า
```bash
npm install
npm run typecheck
npm run build
npx wrangler deploy
```

### ตั้งค่ารหัสผ่านหลังบ้าน (`/admin`)
```bash
npx wrangler secret put ADMIN_TOKEN
```
