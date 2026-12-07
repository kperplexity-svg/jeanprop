import { safeJsonLd } from "./seo";
import type { CategoryRow, Env, ProductRow } from "./types";

export function esc(s: string | number | null | undefined): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface PageMeta {
  title: string;
  description: string;
  canonicalPath: string;
  ogImage?: string;
  ogType?: "website" | "article" | "product";
  noindex?: boolean;
  preloadHero?: string;
  includeTurnstile?: boolean;
  schemas?: Array<Record<string, unknown> | null>;
  activeNav?: string;
}

export function renderLayout(
  env: Env,
  meta: PageMeta,
  categories: CategoryRow[],
  bodyHtml: string
): string {
  const siteUrl = env.SITE_URL.replace(/\/$/, "");
  const cdnUrl = env.CDN_URL.replace(/\/$/, "");
  const canonical = `${siteUrl}${meta.canonicalPath.startsWith("/") ? meta.canonicalPath : `/${meta.canonicalPath}`}`;
  const ogImg = meta.ogImage || `${cdnUrl}/site/og-cover.jpg`;
  const schemasHtml = (meta.schemas || [])
    .filter(Boolean)
    .map((s) => `<script type="application/ld+json">${safeJsonLd(s)}</script>`)
    .join("\n  ");

  const navItems = [
    { href: "/", label: "หน้าแรก", key: "home" },
    { href: "/catalog", label: "แคตตาล็อกยีนส์", key: "catalog" },
    { href: "/wholesale", label: "เงื่อนไขขายส่ง", key: "wholesale" },
    { href: "/blog", label: "คู่มือขายส่ง", key: "blog" },
    { href: "/about", label: "เกี่ยวกับเรา", key: "about" },
    { href: "/contact", label: "ขอใบเสนอราคา", key: "contact" },
  ];

  return `<!doctype html>
<html lang="th" dir="ltr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(meta.title)}</title>
  <meta name="description" content="${esc(meta.description)}">
  <meta name="robots" content="${meta.noindex ? "noindex,nofollow" : "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1"}">
  <link rel="canonical" href="${esc(canonical)}">
  <link rel="alternate" hreflang="th-TH" href="${esc(canonical)}">
  <link rel="alternate" hreflang="x-default" href="${esc(canonical)}">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="manifest" href="/manifest.webmanifest">
  <meta name="theme-color" content="#0F1D32">

  <meta property="og:locale" content="th_TH">
  <meta property="og:type" content="${esc(meta.ogType || "website")}">
  <meta property="og:site_name" content="JeansProp ขายส่งกางเกงยีนส์">
  <meta property="og:title" content="${esc(meta.title)}">
  <meta property="og:description" content="${esc(meta.description)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:image" content="${esc(ogImg)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(meta.title)}">
  <meta name="twitter:description" content="${esc(meta.description)}">
  <meta name="twitter:image" content="${esc(ogImg)}">

  <link rel="preconnect" href="${esc(cdnUrl)}" crossorigin>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  ${meta.preloadHero ? `<link rel="preload" as="image" href="${esc(meta.preloadHero)}" fetchpriority="high">` : ""}
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@700;800&display=swap" media="print" onload="this.media='all'">
  <noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@700;800&display=swap"></noscript>
  <link rel="stylesheet" href="/assets/styles.css">
  ${meta.includeTurnstile ? `<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>` : ""}
  ${schemasHtml}
</head>
<body>
  <a class="skip-link" href="#main-content">ข้ามไปยังเนื้อหาหลัก</a>

  <div class="top-strip">
    <div class="container top-strip-inner">
      <span><strong>ขายส่งกางเกงยีนส์ตรงจากแหล่งโรงงาน</strong> • คละแบบ คละไซส์ พร้อมส่งทั่วไทย</span>
      <span>รับใบเสนอราคาส่งทางแบบฟอร์มออนไลน์ • คัด QC ทุกตัว ตั้งแต่ปี 2018</span>
    </div>
  </div>

  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="/" aria-label="JeansProp หน้าแรก">
        <span class="brand-mark" aria-hidden="true">JP</span>
        <span>
          JeansProp
          <span class="brand-sub">ขายส่งกางเกงยีนส์</span>
        </span>
      </a>

      <nav class="main-nav" aria-label="เมนูหลัก">
        ${navItems
          .map(
            (n) =>
              `<a href="${n.href}"${meta.activeNav === n.key ? ' aria-current="page"' : ""}>${n.label}</a>`
          )
          .join("")}
      </nav>

      <div class="header-actions">
        <button type="button" class="bag-trigger" data-open-drawer="bag-drawer" aria-label="เปิดรายการขอราคาส่ง">
          <span>ใบขอราคาส่ง</span>
          <span class="bag-count" data-bag-count>0</span>
        </button>
        <a class="btn btn-primary btn-sm" href="/contact#quote-form" style="display:none;" id="hdr-quote-cta">ขอเรทส่ง</a>
        <button type="button" class="menu-toggle" data-open-drawer="nav-drawer" aria-label="เปิดเมนูนำทาง">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
      </div>
    </div>
  </header>

  <main id="main-content">
    ${bodyHtml}
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <div class="brand" style="color:#fff;margin-bottom:12px;">
            <span class="brand-mark">JP</span>
            <span>JeansProp<span class="brand-sub" style="color:#b6beca;">ขายส่งกางเกงยีนส์ ราคาโรงงาน</span></span>
          </div>
          <p style="margin:0 0 14px;font-size:14.5px;max-width:34ch;color:#c7c1b5;">
            ศูนย์รวมขายส่งกางเกงยีนส์แฟชั่นและยีนส์คุณภาพมาตรฐานโรงงานตั้งแต่ปี 2018 คัดแพทเทิร์นสวยพร้อมส่งทั่วประเทศไทย สำหรับร้านค้าออนไลน์ พ่อค้าแม่ค้า และเจ้าของแบรนด์
          </p>
          <p style="margin:0;font-size:13px;color:#9ca3af;">พื้นที่จัดส่ง: ชลบุรี • กรุงเทพฯ • และทั่วประเทศ 77 จังหวัด</p>
        </div>

        <div>
          <h2 class="footer-title">หมวดหมู่ขายส่ง</h2>
          <ul class="footer-links">
            ${categories
              .slice(0, 7)
              .map((c) => `<li><a href="/category/${esc(c.slug)}">${esc(c.name_th)}</a></li>`)
              .join("")}
          </ul>
        </div>

        <div>
          <h2 class="footer-title">ข้อมูลและบริการ</h2>
          <ul class="footer-links">
            <li><a href="/catalog">แคตตาล็อกกางเกงยีนส์ทั้งหมด</a></li>
            <li><a href="/wholesale">เงื่อนไขขายส่ง &amp; ขั้นตอนสั่งซื้อ</a></li>
            <li><a href="/blog">คู่มือพ่อค้าแม่ค้ายีนส์ 2026</a></li>
            <li><a href="/about">เกี่ยวกับ JeansProp</a></li>
            <li><a href="/contact#quote-form">แบบฟอร์มขอใบเสนอราคาส่ง</a></li>
          </ul>
        </div>

        <div>
          <h2 class="footer-title">ช่องทางรับคำขอราคาส่ง</h2>
          <p style="margin:0 0 14px;font-size:14px;color:#c7c1b5;">
            เพื่อความเป็นส่วนตัวและป้องกันสแปม ทางร้านรับแจ้งรายการและคำขอเรทราคาส่งผ่านแบบฟอร์มออนไลน์พร้อมระบบยืนยันตัวตน Cloudflare Turnstile โดยทีมงานจะติดต่อกลับตามช่องทางที่คุณระบุ
          </p>
          <a href="/contact#quote-form" class="btn btn-copper btn-sm btn-full">ส่งคำขอใบเสนอราคาส่ง</a>
        </div>
      </div>

      <div class="footer-bottom">
        <span>&copy; 2018–2026 JeansProp (jeansprop.com) — ขายส่งกางเกงยีนส์คุณภาพโรงงาน</span>
        <span><a href="/sitemap.xml">Sitemap</a> • <a href="/llms.txt">LLMs.txt</a> • <a href="/about">มาตรฐานร้าน</a></span>
      </div>
    </div>
  </footer>

  <!-- App-Like Frosted Mobile Bottom Dock -->
  <nav class="mobile-dock" aria-label="เมนูด่วนมือถือ">
    <a class="dock-item" href="/"${meta.activeNav === "home" ? ' aria-current="page"' : ""}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>
      <span>หน้าแรก</span>
    </a>
    <a class="dock-item" href="/catalog"${meta.activeNav === "catalog" ? ' aria-current="page"' : ""}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
      <span>แคตตาล็อก</span>
    </a>
    <button type="button" class="dock-item" data-open-drawer="bag-drawer" aria-label="เปิดรายการขอราคาส่ง">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>
      <span class="dock-badge" data-bag-count>0</span>
      <span>รายการ</span>
    </button>
    <a class="dock-cta" href="/contact#quote-form">ขอเรทส่งฟรี</a>
  </nav>

  <!-- Mobile Navigation Drawer -->
  <div class="mobile-drawer" id="nav-drawer" aria-hidden="true" role="dialog" aria-modal="true" aria-label="เมนูนำทาง">
    <div class="drawer-backdrop"></div>
    <div class="drawer-panel">
      <div class="drawer-head">
        <h2>เมนู JeansProp</h2>
        <button type="button" class="drawer-close" data-close-drawer aria-label="ปิด">&times;</button>
      </div>
      <div class="drawer-body">
        <nav class="drawer-nav">
          ${navItems.map((n) => `<a href="${n.href}"><span>${n.label}</span><span style="color:var(--ink-500);font-size:14px;">&rsaquo;</span></a>`).join("")}
        </nav>
        <hr style="border:0;border-top:1px solid var(--border);margin:16px 0;">
        <p style="font-size:12px;font-weight:700;letter-spacing:0.06em;color:var(--copper-600);margin:0 0 8px;">หมวดหมู่กางเกงยีนส์ขายส่ง</p>
        <nav class="drawer-nav">
          ${categories.map((c) => `<a href="/category/${esc(c.slug)}" style="font-size:14.5px;font-weight:500;"><span>${esc(c.name_th)}</span><span style="color:var(--ink-500);font-size:13px;">&rsaquo;</span></a>`).join("")}
        </nav>
      </div>
      <div class="drawer-foot">
        <a href="/contact#quote-form" class="btn btn-copper btn-full">ขอใบเสนอราคาส่งทันที</a>
      </div>
    </div>
  </div>

  <!-- Bottom Sheet (Mobile) / Slide-Over (Desktop): Wholesale Quote Request Bag -->
  <div class="mobile-drawer" id="bag-drawer" aria-hidden="true" role="dialog" aria-modal="true" aria-label="รายการขอใบเสนอราคาส่ง">
    <div class="drawer-backdrop"></div>
    <div class="drawer-panel">
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="drawer-head">
        <h2>ใบขอราคาส่ง (<span data-bag-count>0</span> รุ่น)</h2>
        <button type="button" class="drawer-close" data-close-drawer aria-label="ปิด">&times;</button>
      </div>
      <div class="drawer-body">
        <div id="quote-bag-list" class="bag-list"></div>
      </div>
      <div class="drawer-foot">
        <div id="quote-bag-summary" class="bag-summary" style="display:none;"></div>
        <div style="display:grid;gap:8px;">
          <a href="/contact#quote-form" class="btn btn-copper btn-full">ส่งข้อมูลขอใบเสนอราคาส่ง &rarr;</a>
          <button type="button" class="btn btn-ghost btn-sm btn-full" data-close-drawer>เลือกดูรุ่นเพิ่มเติม</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Bottom Sheet (Mobile) / Slide-Over (Desktop): Quick-View Product Specs -->
  <div class="mobile-drawer" id="quickview-drawer" aria-hidden="true" role="dialog" aria-modal="true" aria-label="ดูสเปกสินค้าแบบเร็ว">
    <div class="drawer-backdrop"></div>
    <div class="drawer-panel">
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="drawer-head">
        <h2>ดูสเปกสินค้าขายส่ง</h2>
        <button type="button" class="drawer-close" data-close-drawer aria-label="ปิด">&times;</button>
      </div>
      <div class="drawer-body" id="qv-body"></div>
      <div class="drawer-foot" id="qv-foot" style="display:grid;gap:8px;"></div>
    </div>
  </div>

  <!-- Floating Non-Blocking Toast -->
  <div id="jp-toast" class="jp-toast" role="status" aria-live="polite"></div>

  <script src="/assets/app.js" defer></script>
</body>
</html>`;
}

export function renderProductCard(product: ProductRow, catMap: Map<string, CategoryRow>): string {
  const catName = catMap.get(product.category_slug)?.name_th || "กางเกงยีนส์ขายส่ง";
  const searchIndex = [
    product.sku,
    product.title_th,
    product.subtitle_th,
    catName,
    product.fit_type,
    product.wash_color,
    product.fabric_spec,
  ].join(" ");
  return `<article class="product-card" data-product-card data-search-text="${esc(searchIndex)}">
  <div class="product-media-wrap">
    <a class="product-media" href="/products/${esc(product.slug)}">
      <img
        src="${esc(product.image_sm_url || product.image_url)}"
        srcset="${esc(product.image_sm_url || product.image_url)} 480w, ${esc(product.image_url)} 900w"
        sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 280px"
        alt="${esc(product.image_alt)}"
        width="480" height="643" loading="lazy" decoding="async">
      <span class="product-sku">${esc(product.sku)}</span>
    </a>
    <button
      type="button"
      class="qv-btn"
      data-quick-view
      data-sku="${esc(product.sku)}"
      data-title="${esc(product.title_th)}"
      data-img="${esc(product.image_url)}"
      data-slug="${esc(product.slug)}"
      data-cat="${esc(catName)}"
      data-fit="${esc(product.fit_type)}"
      data-fabric="${esc(product.fabric_spec)}"
      data-wash="${esc(product.wash_color)}"
      data-sizes="${esc(product.sizes_available)}"
      aria-label="ดูสเปกแบบเร็ว ${esc(product.sku)}">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
    </button>
  </div>
  <div class="product-body">
    <span class="product-cat">${esc(catName)}</span>
    <h3 class="product-title"><a href="/products/${esc(product.slug)}">${esc(product.title_th)}</a></h3>
    <p class="product-spec">${esc(product.fit_type)} • ${esc(product.sizes_available)}</p>
    <div class="product-foot">
      <span class="quote-hint">เรทส่งตามจำนวน • ขอราคา</span>
      <button
        type="button"
        class="btn btn-primary btn-sm btn-full"
        data-add-quote
        data-sku="${esc(product.sku)}"
        data-title="${esc(product.title_th)}"
        data-img="${esc(product.image_sm_url || product.image_url)}"
        data-label="+ ขอราคาส่ง">
        + ขอราคาส่ง
      </button>
    </div>
  </div>
</article>`;
}

export function renderQuoteForm(
  env: Env,
  opts: { sourcePage: string; prefillSku?: string; prefillTitle?: string; formId?: string }
): string {
  return `<div class="form-card" id="${esc(opts.formId || "quote-form")}">
  <h3 style="margin:0 0 6px;font-size:21px;color:var(--indigo-900);">ส่งข้อมูลขอใบเสนอราคาขายส่ง</h3>
  <p style="margin:0 0 20px;font-size:14.5px;color:var(--ink-500);">
    กรอกจำนวนที่ต้องการและช่องทางให้ทีมงานติดต่อกลับ (ไม่มีการเปิดเผยข้อมูลส่วนตัวสู่สาธารณะ)
  </p>

  <form data-quote-form method="post" action="/api/inquiry" novalidate>
    <input type="hidden" name="source_page" value="${esc(opts.sourcePage)}">
    <input type="hidden" name="selected_items" data-selected-items-input${opts.prefillSku ? ` data-prefill-sku="${esc(opts.prefillSku)}" data-prefill-title="${esc(opts.prefillTitle || "")}"` : ""} value="[]">
    <!-- Anti-spam Honeypot (hidden from humans) -->
    <div style="position:absolute;left:-10000px;top:auto;width:1px;height:1px;overflow:hidden;" aria-hidden="true">
      <label for="website_hp">Website</label>
      <input type="text" id="website_hp" name="website_hp" tabindex="-1" autocomplete="off">
    </div>

    <div class="form-grid">
      <div class="selected-preview" data-selected-preview>
        <strong>รุ่นที่เลือกไว้:</strong> กำลังโหลดรายการ...
      </div>

      <div class="form-grid form-grid-2">
        <div class="field">
          <label for="q_name">ชื่อผู้ติดต่อ / ชื่อร้านค้า *</label>
          <input id="q_name" name="customer_name" type="text" required maxlength="120" placeholder="เช่น คุณนิดา / ร้าน Denim House">
        </div>
        <div class="field">
          <label for="q_biz">รูปแบบร้านค้า *</label>
          <select id="q_biz" name="business_type" required>
            <option value="ร้านค้าออนไลน์ / ไลฟ์สด (TikTok / Shopee / FB)">ร้านค้าออนไลน์ / ไลฟ์สด (TikTok / Shopee / FB)</option>
            <option value="หน้าร้านขายปลีก / ตลาดนัด">หน้าร้านขายปลีก / ตลาดนัด</option>
            <option value="ผู้เริ่มต้นเปิดร้านขายยีนส์ใหม่">ผู้เริ่มต้นเปิดร้านขายยีนส์ใหม่</option>
            <option value="เจ้าของแบรนด์ / สั่งจำนวนมาก (OEM/Wholesale)">เจ้าของแบรนด์ / สั่งจำนวนมาก (Wholesale/OEM)</option>
          </select>
        </div>
      </div>

      <div class="form-grid form-grid-2">
        <div class="field">
          <label for="q_channel">ช่องทางให้ทีมงานติดต่อกลับ *</label>
          <select id="q_channel" name="contact_channel" required>
            <option value="LINE ID">LINE ID</option>
            <option value="อีเมล">อีเมล</option>
            <option value="เบอร์โทรศัพท์">เบอร์โทรศัพท์</option>
            <option value="Facebook Page">Facebook Page</option>
          </select>
        </div>
        <div class="field">
          <label for="q_contact">ระบุ LINE ID / เบอร์โทร / อีเมลของคุณ *</label>
          <input id="q_contact" name="contact_value" type="text" required maxlength="140" placeholder="เช่น @myshop หรือ 08x-xxx-xxxx">
        </div>
      </div>

      <div class="form-grid form-grid-2">
        <div class="field">
          <label for="q_email">อีเมลสำหรับรับใบเสนอราคา (ถ้ามี)</label>
          <input id="q_email" name="customer_email" type="email" maxlength="140" placeholder="you@example.com">
        </div>
        <div class="field">
          <label for="q_qty">จำนวนที่ต้องการสั่งโดยประมาณ *</label>
          <select id="q_qty" name="quantity_tier" required>
            <option value="10–29 ตัว (ชุดทดลอง คละทรง)">10–29 ตัว (ชุดทดลอง คละทรง)</option>
            <option value="30–49 ตัว (เรทขายส่งร้านค้า)">30–49 ตัว (เรทขายส่งร้านค้า)</option>
            <option value="50–99 ตัว (เรทส่งร้านประจำ)">50–99 ตัว (เรทส่งร้านประจำ)</option>
            <option value="100+ ตัว / ยกแพ็กโรงงาน">100+ ตัว / ยกแพ็กโรงงาน</option>
          </select>
        </div>
      </div>

      <div class="field">
        <label for="q_msg">รายละเอียดเพิ่มเติม / ทรงที่ต้องการ / งบประมาณที่ตั้งไว้</label>
        <textarea id="q_msg" name="message" rows="3" maxlength="1500" placeholder="เช่น ต้องการคละทรงกระบอกใหญ่กับยีนส์สาวอวบ เอว 26-38 นิ้ว จังหวัดปลายทางที่ให้จัดส่ง..."></textarea>
        <span class="field-hint">ข้อมูลของคุณจะถูกส่งตรงถึงทีมงานขายส่งผ่านระบบอีเมลที่ปลอดภัยของ Cloudflare</span>
      </div>

      <div class="cf-turnstile" data-sitekey="${esc(env.TURNSTILE_SITEKEY)}" data-action="wholesale_quote" data-theme="light"></div>

      <div class="form-status" data-form-status role="status" aria-live="polite"></div>

      <button type="submit" class="btn btn-copper btn-full" style="padding-block:14px;font-size:16px;">
        ส่งคำขอใบเสนอราคาขายส่ง
      </button>
    </div>
  </form>
</div>`;
}
