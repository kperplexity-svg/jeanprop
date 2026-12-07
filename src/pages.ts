import { esc, renderLayout, renderProductCard, renderQuoteForm } from "./layout";
import {
  aggregateRatingSchema,
  articleSchema,
  breadcrumbSchema,
  faqSchema,
  itemListSchema,
  orgSchema,
  productSchema,
  websiteSchema,
} from "./seo";
import type {
  ArticleRow,
  CategoryRow,
  Env,
  FaqItem,
  FeedSourceRow,
  IngestionLogRow,
  InquiryRow,
  LegacyRedirectRow,
  ProductRow,
  ReviewRow,
} from "./types";

const HOME_FAQS: FaqItem[] = [
  {
    q: "ขายส่งกางเกงยีนส์ที่ JeansProp สามารถคละแบบ คละสี และคละไซส์ได้ไหม?",
    a: "ได้ครับ ร้านค้าสามารถคละทรง คละสีฟอก และคละไซส์ให้เหมาะกับกลุ่มลูกค้าจริงได้ เพียงเลือกรุ่นที่สนใจใส่รายการขอราคาส่งแล้วส่งแบบฟอร์มเพื่อให้ทีมงานคำนวณเรทที่คุ้มค่าที่สุดให้ครับ",
  },
  {
    q: "ทำไมบนหน้าเว็บถึงไม่แสดงราคาขายส่ง?",
    a: "เนื่องจากเรทราคาขายส่งขึ้นอยู่กับจำนวนสั่งซื้อต่อบิล (เช่น 10–29 ตัว, 30–49 ตัว, 50–99 ตัว หรือ 100+ ตัวขึ้นไป) และรูปแบบการคละรุ่น รวมถึงเพื่อรักษาโครงสร้างราคาขายปลีกให้พ่อค้าแม่ค้าที่เป็นคู่ค้าของเราครับ",
  },
  {
    q: "ภาพสินค้าบนเว็บเป็นงานจริงหรือมีตัวหนังสือแปะไหม?",
    a: "ทุกภาพสินค้าบน JeansProp ผ่านระบบคัดกรองภาพที่ไม่มีตัวหนังสือ สติกเกอร์ หรือโลโก้รบกวน และปรับแต่งแสงสตูดิโอให้เห็นเนื้อผ้าและทรงกางเกงชัดเจน เพื่อช่วยร้านค้าประเมินงานได้ตรงปกที่สุด",
  },
  {
    q: "จัดส่งต่างจังหวัดได้หรือไม่ และใช้เวลาจัดส่งกี่วัน?",
    a: "จัดส่งทั่วประเทศไทยทั้ง 77 จังหวัด ผ่านขนส่งด่วนเอกชนและขนส่งสินค้าส่งเหมาลัง โดยปกติจัดเตรียมและส่งออกภายใน 1–2 วันทำการหลังยืนยันออเดอร์ครับ",
  },
  {
    q: "ต้องการเริ่มขายกางเกงยีนส์แต่ยังไม่รู้จะเลือกทรงไหน ทีมงานช่วยแนะนำได้ไหม?",
    a: "ได้ครับ แจ้งช่องทางขาย (เช่น TikTok Shop, Shopee, ไลฟ์สด หรือหน้าร้าน) และงบประมาณเบื้องต้นในแบบฟอร์มขอใบเสนอราคา ทีมงานจะจัดเซ็ตทรงขายดีและสัดส่วนไซส์ที่หมุนเวียนไวให้ทันทีครับ",
  },
];

export function renderHomePage(
  env: Env,
  data: {
    categories: CategoryRow[];
    featuredProducts: ProductRow[];
    articles: ArticleRow[];
    reviews: ReviewRow[];
  }
): string {
  const catMap = new Map(data.categories.map((c) => [c.slug, c]));
  const cdn = env.CDN_URL.replace(/\/$/, "");
  const site = env.SITE_URL.replace(/\/$/, "");

  const body = `
<section class="hero">
  <div class="container hero-grid">
    <div>
      <p class="hero-eyebrow">WHOLESALE DENIM DIRECT • SINCE 2018</p>
      <h1>ขายส่งกางเกงยีนส์ คุณภาพโรงงาน คละแบบคละไซส์ พร้อมส่งทั่วไทย</h1>
      <p class="hero-lead">
        คัดเกรดกางเกงยีนส์แฟชั่น ขากระบอก แบกกี้ ยีนส์แต่งขาด ยีนส์สาวอวบ และยีนส์ผ้าดิบชาย สำหรับพ่อค้าแม่ค้า ร้านค้าออนไลน์ และเจ้าของแบรนด์ เลือกรุ่นที่ต้องการแล้วส่งใบขอราคาส่งได้ทันที
      </p>
      <div class="hero-cta-row">
        <a class="btn btn-primary" href="/contact#quote-form">ขอใบเสนอราคาส่งทันที</a>
        <a class="btn btn-outline" href="/catalog">ดูแคตตาล็อกทั้งหมด</a>
      </div>
      <div class="hero-metrics">
        <div>
          <span class="metric-val">8+ ปี</span>
          <span class="metric-lbl">ประสบการณ์ขายส่งยีนส์</span>
        </div>
        <div>
          <span class="metric-val">คละแบบได้</span>
          <span class="metric-lbl">จัดเซ็ตไซส์ตามหน้าร้าน</span>
        </div>
        <div>
          <span class="metric-val">77 จังหวัด</span>
          <span class="metric-lbl">จัดส่งด่วนทั่วประเทศ</span>
        </div>
      </div>
    </div>

    <div class="hero-media">
      <img
        src="${cdn}/site/hero-showroom-xl.webp"
        srcset="${cdn}/site/hero-showroom-md.webp 800w, ${cdn}/site/hero-showroom-xl.webp 1440w"
        sizes="(max-width: 960px) 94vw, 52vw"
        alt="โชว์รูมขายส่งกางเกงยีนส์ JeansProp รวมยีนส์ขากระบอก ยีนส์ฟอก สีดำ และสีขาวคัดเกรดโรงงาน"
        width="1440" height="804" fetchpriority="high" decoding="async">
      <div class="hero-caption">
        <span><strong>คอลเลกชันขายส่ง 2026</strong> — คัดผ้าเดนิม 11–14 oz พร้อมส่ง</span>
        <a href="/catalog" style="color:#f6cca0;font-weight:700;">ดูรุ่นทั้งหมด &rarr;</a>
      </div>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head">
      <div>
        <p class="section-kicker">WHOLESALE CATEGORIES</p>
        <h2 class="section-title">หมวดหมู่ขายส่งกางเกงยีนส์ครบทุกทรงขายดี</h2>
        <p class="section-desc">เลือกชมตามกลุ่มสินค้าที่ร้านของคุณโฟกัส ทั้งยีนส์แฟชั่นผู้หญิง ขากระบอกแบกกี้ ยีนส์สาวอวบไซส์ใหญ่ และยีนส์ผู้ชายผ้าดิบ</p>
      </div>
      <a class="btn btn-outline btn-sm" href="/catalog">ดูสินค้าทั้งหมด &rarr;</a>
    </div>

    <div class="cat-grid">
      ${data.categories
        .map(
          (c) => `<a class="cat-card" href="/category/${esc(c.slug)}">
        <div class="cat-thumb">
          <img src="${esc(c.hero_image.replace(".webp", "-sm.webp"))}" alt="${esc(c.name_th)} ขายส่งกางเกงยีนส์" width="480" height="360" loading="lazy" decoding="async">
        </div>
        <div class="cat-body">
          <h3 class="cat-name">${esc(c.name_th)}</h3>
          <p class="cat-meta">${esc(c.name_en)} ${c.product_count ? `• ${c.product_count} รุ่น` : ""}</p>
        </div>
      </a>`
        )
        .join("")}
    </div>
  </div>
</section>

<section class="section section-linen">
  <div class="container">
    <div class="section-head">
      <div>
        <p class="section-kicker">CURATED BESTSELLERS</p>
        <h2 class="section-title">รุ่นกางเกงยีนส์ขายส่งแนะนำ ประจำเดือนธันวาคม 2026</h2>
        <p class="section-desc">กดเพิ่มรุ่นที่สนใจลงในรายการขอราคาส่งได้ไม่จำกัด แล้วส่งแบบฟอร์มครั้งเดียวเพื่อรับตารางเรทส่งเฉพาะร้านคุณ</p>
      </div>
      <a class="btn btn-primary btn-sm" href="/catalog">เปิดแคตตาล็อกครบทุกรุ่น</a>
    </div>

    <div class="product-grid">
      ${data.featuredProducts.map((p) => renderProductCard(p, catMap)).join("")}
    </div>
  </div>
</section>

<section class="section section-indigo">
  <div class="container">
    <div class="section-head">
      <div>
        <p class="section-kicker">WHOLESALE PROGRAMS</p>
        <h2 class="section-title">ระดับการสั่งซื้อขายส่ง ยืดหยุ่นตามขนาดร้าน</h2>
        <p class="section-desc">ไม่แสดงราคาหน้าเว็บเพื่อปกป้องราคาขายปลีกของคู่ค้า — ส่งจำนวนที่ต้องการเพื่อให้ทีมงานออกใบเสนอราคาส่งที่ดีที่สุดให้เฉพาะคุณ</p>
      </div>
      <a class="btn btn-copper btn-sm" href="/wholesale">ดูรายละเอียดเงื่อนไขขายส่ง</a>
    </div>

    <div class="tier-grid">
      <div class="tier-card">
        <span class="tier-tag">Starter Pack</span>
        <h3 class="tier-qty">10 – 29 ตัว</h3>
        <ul class="tier-list">
          <li>เหมาะสำหรับร้านเริ่มต้นและทดสอบตลาดไลฟ์สด</li>
          <li>คละทรง คละสี และคละไซส์ขายดีได้</li>
          <li>ทีมงานช่วยแนะนำสัดส่วนไซส์ S–XL</li>
        </ul>
        <a class="btn btn-outline btn-sm" style="color:#fff;border-color:rgba(255,255,255,0.35);" href="/contact#quote-form">ขอเรทส่งชุดเริ่มต้น</a>
      </div>

      <div class="tier-card featured">
        <span class="tier-tag">Most Popular • Retail &amp; Live</span>
        <h3 class="tier-qty">30 – 99 ตัว</h3>
        <ul class="tier-list">
          <li>เหมาะสำหรับร้านออนไลน์ TikTok / Shopee และหน้าร้าน</li>
          <li>รับเรทราคาส่งระดับคู่ค้าร้านประจำ</li>
          <li>คละครบทั้งยีนส์ผู้หญิง แบกกี้ สาวอวบ และขาสั้น</li>
          <li>มีภาพสตูดิโอคลีนไม่มีตัวหนังสือช่วยโปรโมต</li>
        </ul>
        <a class="btn btn-copper btn-sm" href="/contact#quote-form">ขอใบเสนอราคาเรทร้านค้า</a>
      </div>

      <div class="tier-card">
        <span class="tier-tag">Factory Volume</span>
        <h3 class="tier-qty">100+ ตัว / ยกแพ็ก</h3>
        <ul class="tier-list">
          <li>เรทต้นทุนระดับโรงงานสำหรับร้านค้าส่งต่อและแบรนด์</li>
          <li>จัดแพ็กครบไซส์ต่อเนื่อง รองรับการรีออเดอร์</li>
          <li>จัดส่งผ่านขนส่งเอกชนเหมาลังคุ้มค่าทั่วประเทศ</li>
        </ul>
        <a class="btn btn-outline btn-sm" style="color:#fff;border-color:rgba(255,255,255,0.35);" href="/contact#quote-form">ขอเรทส่งจำนวนมาก</a>
      </div>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head">
      <div>
        <p class="section-kicker">HOW TO ORDER</p>
        <h2 class="section-title">ขั้นตอนสั่งกางเกงยีนส์ขายส่งใน 4 ขั้นตอนง่ายๆ</h2>
      </div>
    </div>
    <div class="steps-grid">
      <div class="step-card">
        <span class="step-num">STEP 01</span>
        <h3>เลือกรุ่นจากแคตตาล็อก</h3>
        <p>กดปุ่ม “เพิ่มลงใบขอราคาส่ง” ในรุ่นที่สนใจ หรือแจ้งเฉพาะหมวดหมู่และงบประมาณให้ทีมงานช่วยคัด</p>
      </div>
      <div class="step-card">
        <span class="step-num">STEP 02</span>
        <h3>ส่งข้อมูลผ่านแบบฟอร์ม</h3>
        <p>ระบุจำนวนที่ต้องการและช่องทางติดต่อกลับที่สะดวก ข้อมูลปลอดภัยและไม่เผยแพร่สู่สาธารณะ</p>
      </div>
      <div class="step-card">
        <span class="step-num">STEP 03</span>
        <h3>รับใบเสนอราคาส่ง</h3>
        <p>ทีมงานตรวจสอบสต็อกพร้อมส่งและส่งตารางเรทราคาส่งพิเศษกลับไปตามช่องทางที่คุณเลือก</p>
      </div>
      <div class="step-card">
        <span class="step-num">STEP 04</span>
        <h3>QC และจัดส่งด่วนทั่วไทย</h3>
        <p>ตรวจเช็กงานเย็บ-ซิป-ไซส์ก่อนแพ็กทุกตัว และจัดส่งด่วนถึงหน้าร้านหรือบ้านคุณทั่วประเทศ</p>
      </div>
    </div>
  </div>
</section>

<section class="section section-linen">
  <div class="container">
    <div class="section-head">
      <div>
        <p class="section-kicker">TRUSTED REVIEWS</p>
        <h2 class="section-title">เสียงตอบรับจากพ่อค้าแม่ค้าและคู่ค้าขายส่ง</h2>
      </div>
      <a class="btn btn-outline btn-sm" href="/about">อ่านมาตรฐานโรงงานของเรา</a>
    </div>
    <div class="reviews-grid">
      ${data.reviews
        .map(
          (r) => `<div class="review-card">
        <div class="stars" aria-label="${r.rating} ดาว">${"★".repeat(r.rating)}</div>
        <p class="review-text">“${esc(r.review_text)}”</p>
        <div class="review-author">
          ${esc(r.author_name)}
          <span class="review-source">${esc(r.author_role)} • ${esc(r.source_label)}</span>
        </div>
      </div>`
        )
        .join("")}
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head">
      <div>
        <p class="section-kicker">WHOLESALE KNOWLEDGE HUB</p>
        <h2 class="section-title">คู่มือขายส่งกางเกงยีนส์สำหรับเจ้าของร้านยุคใหม่</h2>
        <p class="section-desc">อัปเดตเทรนด์ทรงยีนส์ขายดี ความรู้เรื่องผ้าเดนิม และกลยุทธ์บริหารสต็อกให้ขายคล่องไม่จมทุน</p>
      </div>
      <a class="btn btn-outline btn-sm" href="/blog">อ่านบทความทั้งหมด &rarr;</a>
    </div>

    <div class="article-grid">
      ${data.articles
        .slice(0, 4)
        .map(
          (a) => `<article class="article-card">
        <a class="article-thumb" href="/blog/${esc(a.slug)}">
          <img src="${esc(a.cover_image)}" alt="${esc(a.cover_alt)}" width="480" height="300" loading="lazy" decoding="async">
        </a>
        <div class="article-body">
          <span class="article-tag">${esc(a.category_tag)}</span>
          <h3 class="article-title"><a href="/blog/${esc(a.slug)}">${esc(a.title_th)}</a></h3>
          <p class="article-excerpt">${esc(a.excerpt_th)}</p>
          <span class="article-meta">อ่านประมาณ ${a.reading_minutes} นาที</span>
        </div>
      </article>`
        )
        .join("")}
    </div>
  </div>
</section>

<section class="section section-linen">
  <div class="container quote-layout">
    <div>
      <p class="section-kicker">FAQ &amp; DIRECT QUOTE</p>
      <h2 class="section-title" style="margin-bottom:14px;">คำถามที่พบบ่อย &amp; ขอใบเสนอราคาส่ง</h2>
      <p style="margin:0 0 22px;color:var(--ink-700);">
        พร้อมรับเรทราคาส่งกางเกงยีนส์สำหรับร้านของคุณแล้วหรือยัง? เลือกรุ่นหรือระบุจำนวนที่ต้องการในแบบฟอร์มด้านข้าง ทีมงานพร้อมตอบกลับอย่างรวดเร็ว
      </p>
      <div class="faq-list">
        ${HOME_FAQS.map(
          (f, i) => `<details class="faq-item"${i === 0 ? " open" : ""}>
          <summary>${esc(f.q)}</summary>
          <p class="faq-answer">${esc(f.a)}</p>
        </details>`
        ).join("")}
      </div>
    </div>

    <div>
      ${renderQuoteForm(env, { sourcePage: "/", formId: "home-quote-form" })}
    </div>
  </div>
</section>`;

  return renderLayout(
    env,
    {
      title: "ขายส่งกางเกงยีนส์ ราคาโรงงาน คละแบบคละไซส์ พร้อมส่งทั่วไทย | JeansProp",
      description:
        "JeansProp แหล่งขายส่งกางเกงยีนส์คุณภาพโรงงานตั้งแต่ปี 2018 ครบทุกทรงขายดี ขากระบอก แบกกี้ ยีนส์ผู้หญิง ยีนส์สาวอวบ ยีนส์ผู้ชาย คละแบบคละไซส์ได้ ส่งคำขอใบเสนอราคาส่งผ่านเว็บได้ทันที",
      canonicalPath: "/",
      preloadHero: `${cdn}/site/hero-showroom-xl.webp`,
      includeTurnstile: true,
      activeNav: "home",
      schemas: [
        orgSchema(site, cdn),
        websiteSchema(site),
        itemListSchema(site, "กางเกงยีนส์ขายส่งแนะนำ JeansProp", data.featuredProducts),
        faqSchema(HOME_FAQS),
        aggregateRatingSchema(site, data.reviews),
      ],
    },
    data.categories,
    body
  );
}

export function renderCatalogPage(
  env: Env,
  data: {
    categories: CategoryRow[];
    products: ProductRow[];
    activeCategory?: CategoryRow | null;
    query?: string;
  }
): string {
  const catMap = new Map(data.categories.map((c) => [c.slug, c]));
  const site = env.SITE_URL.replace(/\/$/, "");
  const cdn = env.CDN_URL.replace(/\/$/, "");
  const active = data.activeCategory;
  const q = (data.query || "").trim();

  const h1 = active
    ? active.h1_th
    : q
      ? `ผลการค้นหากางเกงยีนส์ขายส่ง: “${q}”`
      : "แคตตาล็อกขายส่งกางเกงยีนส์ทั้งหมด — คัดเกรดพร้อมส่ง 2026";
  const intro = active
    ? active.intro_th
    : "เลือกชมกางเกงยีนส์ขายส่งครบทุกหมวดหมู่ ภาพถ่ายสตูดิโอคลีนไม่มีตัวหนังสือแปะ กดเพิ่มรุ่นที่สนใจลงในใบขอราคาส่งแล้วส่งให้ทีมงานคำนวณเรทส่งได้ทันที";

  const canonicalPath = active ? `/category/${active.slug}` : "/catalog";
  const breadcrumbs = active
    ? [
        { name: "หน้าแรก", path: "/" },
        { name: "แคตตาล็อกขายส่ง", path: "/catalog" },
        { name: active.name_th, path: `/category/${active.slug}` },
      ]
    : [
        { name: "หน้าแรก", path: "/" },
        { name: "แคตตาล็อกขายส่งกางเกงยีนส์", path: "/catalog" },
      ];

  const body = `
<section class="section" style="padding-top:34px;">
  <div class="container">
    <nav aria-label="Breadcrumb">
      <ol class="breadcrumbs">
        ${breadcrumbs.map((b, i) => (i < breadcrumbs.length - 1 ? `<li><a href="${esc(b.path)}">${esc(b.name)}</a></li>` : `<li aria-current="page">${esc(b.name)}</li>`)).join("")}
      </ol>
    </nav>

    <div class="section-head" style="margin-bottom:20px;">
      <div>
        <p class="section-kicker">${active ? esc(active.name_en) : "WHOLESALE DENIM CATALOG"}</p>
        <h1 class="section-title">${esc(h1)}</h1>
        <p class="section-desc">${esc(intro)}</p>
      </div>
      <form method="get" action="/catalog" class="catalog-search-form">
        <label class="sr-only" for="cat-search">ค้นหารุ่นกางเกงยีนส์</label>
        <div class="search-input-wrap">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.65" y2="16.65"/></svg>
          <input id="cat-search" type="search" name="q" value="${esc(q)}" placeholder="ค้นหาทรงยีนส์ สี หรือรหัส..." autocomplete="off">
        </div>
        <button type="submit" class="btn btn-primary btn-sm btn-pill">ค้นหา</button>
      </form>
    </div>

    <div class="filter-bar" role="navigation" aria-label="กรองตามหมวดหมู่">
      <a class="filter-chip${!active ? " active" : ""}" href="/catalog">ทั้งหมด</a>
      ${data.categories
        .map(
          (c) =>
            `<a class="filter-chip${active?.slug === c.slug ? " active" : ""}" href="/category/${esc(c.slug)}">${esc(c.name_th)}</a>`
        )
        .join("")}
    </div>

    <div class="live-count-bar">
      <span id="live-product-count">แสดง ${data.products.length} รุ่นพร้อมส่ง</span>
      <span>แตะไอคอนตาเพื่อดูสเปกด่วน</span>
    </div>

    ${
      data.products.length
        ? `<div class="product-grid">${data.products.map((p) => renderProductCard(p, catMap)).join("")}</div>`
        : `<div style="padding:48px 24px;text-align:center;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-md);">
            <h2 style="margin:0 0 8px;color:var(--indigo-900);">ไม่พบรุ่นสินค้าที่ตรงกับคำค้นหา</h2>
            <p style="margin:0 0 18px;color:var(--ink-500);">ลองดูหมวดหมู่ทั้งหมด หรือส่งสเปกที่ต้องการให้ทีมงานช่วยคัดรุ่นขายส่งให้ครับ</p>
            <a class="btn btn-primary btn-sm" href="/catalog">ดูแคตตาล็อกทั้งหมด</a>
          </div>`
    }

    ${
      active?.seo_body_html
        ? `<div class="prose" style="margin-top:48px;padding-top:32px;border-top:1px solid var(--border);">${active.seo_body_html}</div>`
        : ""
    }
  </div>
</section>

<section class="section section-linen">
  <div class="container quote-layout">
    <div>
      <p class="section-kicker">WHOLESALE QUOTE</p>
      <h2 class="section-title">ต้องการใบเสนอราคาส่งหมวดนี้?</h2>
      <p style="color:var(--ink-700);">กดเลือกรุ่นที่ชอบด้านบน หรือกรอกจำนวนที่ต้องการสั่งซื้อเพื่อให้ทีมงานส่งเรทส่งและสต็อกล่าสุดให้ทันทีครับ</p>
    </div>
    <div>
      ${renderQuoteForm(env, { sourcePage: canonicalPath })}
    </div>
  </div>
</section>`;

  return renderLayout(
    env,
    {
      title: active
        ? active.meta_title
        : q
          ? `ค้นหา “${q}” | ขายส่งกางเกงยีนส์ JeansProp`
          : "แคตตาล็อกขายส่งกางเกงยีนส์ทั้งหมด คละแบบคละไซส์ | JeansProp",
      description: active
        ? active.meta_description
        : "รวมแคตตาล็อกขายส่งกางเกงยีนส์คุณภาพโรงงานครบทุกทรง ทั้งขากระบอก แบกกี้ ยีนส์ผู้หญิง ยีนส์แต่งขาด ยีนส์สาวอวบ และยีนส์ผู้ชาย เลือกรุ่นขอราคาส่งผ่านเว็บได้ทันที",
      canonicalPath,
      ogImage: active?.hero_image || `${cdn}/site/og-cover.jpg`,
      noindex: Boolean(q),
      includeTurnstile: true,
      activeNav: "catalog",
      schemas: [
        orgSchema(site, cdn),
        breadcrumbSchema(site, breadcrumbs),
        itemListSchema(site, h1, data.products),
      ],
    },
    data.categories,
    body
  );
}

export function renderProductDetailPage(
  env: Env,
  data: {
    categories: CategoryRow[];
    product: ProductRow;
    category: CategoryRow | null;
    related: ProductRow[];
  }
): string {
  const { product, category, related, categories } = data;
  const catMap = new Map(categories.map((c) => [c.slug, c]));
  const site = env.SITE_URL.replace(/\/$/, "");
  const cdn = env.CDN_URL.replace(/\/$/, "");

  let highlights: string[] = [];
  try {
    const parsed = JSON.parse(product.highlights_json || "[]");
    if (Array.isArray(parsed)) highlights = parsed.map(String);
  } catch {}

  const breadcrumbs = [
    { name: "หน้าแรก", path: "/" },
    { name: "แคตตาล็อกขายส่ง", path: "/catalog" },
    ...(category ? [{ name: category.name_th, path: `/category/${category.slug}` }] : []),
    { name: product.title_th, path: `/products/${product.slug}` },
  ];

  const body = `
<section class="section" style="padding-top:30px;">
  <div class="container">
    <nav aria-label="Breadcrumb">
      <ol class="breadcrumbs">
        ${breadcrumbs.map((b, i) => (i < breadcrumbs.length - 1 ? `<li><a href="${esc(b.path)}">${esc(b.name)}</a></li>` : `<li aria-current="page">${esc(b.name)}</li>`)).join("")}
      </ol>
    </nav>

    <div class="pdp-grid">
      <div class="pdp-media">
        <img
          src="${esc(product.image_url)}"
          srcset="${esc(product.image_sm_url || product.image_url)} 480w, ${esc(product.image_url)} 900w"
          sizes="(max-width: 900px) 94vw, 46vw"
          alt="${esc(product.image_alt)}"
          width="900" height="1205" fetchpriority="high" decoding="async">
      </div>

      <div>
        <p class="section-kicker">${esc(category?.name_th || "ขายส่งกางเกงยีนส์")} • SKU: ${esc(product.sku)}</p>
        <h1 class="section-title" style="font-size:clamp(24px,3.2vw,34px);margin-bottom:10px;">${esc(product.title_th)}</h1>
        ${product.subtitle_th ? `<p style="margin:0 0 18px;font-size:16.5px;color:var(--ink-700);">${esc(product.subtitle_th)}</p>` : ""}

        <div style="background:var(--linen);border:1px solid var(--border-strong);border-radius:var(--radius-md);padding:16px 18px;margin-bottom:20px;">
          <div style="font-size:13px;font-weight:700;color:var(--copper-600);margin-bottom:4px;">ราคาขายส่ง (WHOLESALE QUOTE-ONLY)</div>
          <div style="font-size:16px;font-weight:700;color:var(--indigo-900);margin-bottom:6px;">สอบถามเรทราคาส่งพิเศษตามจำนวนสั่งซื้อ</div>
          <p style="margin:0;font-size:13.5px;color:var(--ink-700);">${esc(product.moq_note)}</p>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:22px;">
          <button
            type="button"
            class="btn btn-primary"
            style="flex:1;min-width:210px;"
            data-add-quote
            data-sku="${esc(product.sku)}"
            data-title="${esc(product.title_th)}"
            data-img="${esc(product.image_sm_url || product.image_url)}"
            data-label="+ เพิ่มรุ่นนี้ลงใบขอราคาส่ง">
            + เพิ่มรุ่นนี้ลงใบขอราคาส่ง
          </button>
          <a class="btn btn-copper" href="#pdp-quote-form">ส่งแบบฟอร์มขอราคาทันที</a>
        </div>

        <table class="spec-table">
          <tbody>
            <tr><th>รหัสสินค้า (SKU)</th><td>${esc(product.sku)}</td></tr>
            <tr><th>ทรงกางเกง</th><td>${esc(product.fit_type)}</td></tr>
            <tr><th>เนื้อผ้า / สเปก</th><td>${esc(product.fabric_spec)}</td></tr>
            <tr><th>โทนสี / การฟอก</th><td>${esc(product.wash_color)}</td></tr>
            <tr><th>ไซส์ที่มีจำหน่าย</th><td>${esc(product.sizes_available)}</td></tr>
          </tbody>
        </table>

        <h2 style="font-size:18px;color:var(--indigo-900);margin:0 0 10px;">รายละเอียดสินค้าสำหรับร้านค้า</h2>
        <p style="margin:0 0 16px;color:var(--ink-700);">${esc(product.description_th)}</p>

        ${
          highlights.length
            ? `<h3 style="font-size:16px;color:var(--indigo-900);margin:0 0 8px;">จุดเด่นที่ช่วยให้ขายง่าย</h3>
               <ul class="highlights-list">${highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>`
            : ""
        }
      </div>
    </div>
  </div>
</section>

<section class="section section-linen">
  <div class="container quote-layout">
    <div>
      <p class="section-kicker">DIRECT QUOTE FOR ${esc(product.sku)}</p>
      <h2 class="section-title">ขอใบเสนอราคาส่งรุ่น ${esc(product.sku)}</h2>
      <p style="color:var(--ink-700);">ระบบเลือกชื่อรุ่น <strong>${esc(product.title_th)}</strong> ไว้ในแบบฟอร์มให้อัตโนมัติแล้ว หากต้องการคละกับรุ่นอื่นสามารถกดเพิ่มจากรายการด้านล่างได้เลยครับ</p>
    </div>
    <div>
      ${renderQuoteForm(env, {
        sourcePage: `/products/${product.slug}`,
        prefillSku: product.sku,
        prefillTitle: product.title_th,
        formId: "pdp-quote-form",
      })}
    </div>
  </div>
</section>

${
  related.length
    ? `<section class="section">
  <div class="container">
    <div class="section-head">
      <div>
        <p class="section-kicker">RELATED WHOLESALE MODELS</p>
        <h2 class="section-title">รุ่นกางเกงยีนส์ขายส่งที่นิยมสั่งคละคู่กัน</h2>
      </div>
      <a class="btn btn-outline btn-sm" href="/catalog">ดูทุกรุ่น &rarr;</a>
    </div>
    <div class="product-grid">
      ${related.map((p) => renderProductCard(p, catMap)).join("")}
    </div>
  </div>
</section>`
    : ""
}`;

  return renderLayout(
    env,
    {
      title: `${product.title_th} (${product.sku}) | ขายส่งกางเกงยีนส์ JeansProp`,
      description: `${product.title_th} — ${product.fit_type} ${product.fabric_spec} คละไซส์ได้ ขอใบเสนอราคาขายส่งตรงจากโรงงานที่ JeansProp`,
      canonicalPath: `/products/${product.slug}`,
      ogImage: product.image_url,
      ogType: "product",
      preloadHero: product.image_url,
      includeTurnstile: true,
      activeNav: "catalog",
      schemas: [
        orgSchema(site, cdn),
        breadcrumbSchema(site, breadcrumbs),
        productSchema(site, product, category),
      ],
    },
    categories,
    body
  );
}

export function renderWholesalePage(env: Env, categories: CategoryRow[]): string {
  const site = env.SITE_URL.replace(/\/$/, "");
  const cdn = env.CDN_URL.replace(/\/$/, "");
  const breadcrumbs = [
    { name: "หน้าแรก", path: "/" },
    { name: "เงื่อนไขขายส่งกางเกงยีนส์", path: "/wholesale" },
  ];

  const body = `
<section class="section" style="padding-top:34px;">
  <div class="container">
    <nav aria-label="Breadcrumb"><ol class="breadcrumbs"><li><a href="/">หน้าแรก</a></li><li aria-current="page">เงื่อนไขขายส่งกางเกงยีนส์</li></ol></nav>
    <p class="section-kicker">WHOLESALE PROGRAM</p>
    <h1 class="section-title" style="margin-bottom:14px;">เงื่อนไขขายส่งกางเกงยีนส์ ราคาโรงงาน สำหรับพ่อค้าแม่ค้าและแบรนด์</h1>
    <p class="section-desc" style="margin-bottom:32px;">
      JeansProp ออกแบบระบบการสั่งซื้อแบบยืดหยุ่นเพื่อช่วยให้ทั้งร้านเปิดใหม่และร้านค้าส่งขนาดใหญ่สามารถบริหารเงินทุนได้อย่างมีประสิทธิภาพ โดยไม่เปิดเผยราคาส่งบนหน้าเว็บสาธารณะเพื่อรักษากำไรของลูกค้าทุกราย
    </p>

    <div class="steps-grid" style="margin-bottom:44px;">
      <div class="step-card">
        <span class="step-num">TIER 01</span>
        <h3>ชุดเริ่มต้น 10–29 ตัว</h3>
        <p>คละรุ่น คละสี และคละไซส์ได้ เหมาะสำหรับทดลองตลาด ไลฟ์สด หรือเติมแบบใหม่เข้าร้าน</p>
      </div>
      <div class="step-card">
        <span class="step-num">TIER 02</span>
        <h3>เรทร้านค้า 30–49 ตัว</h3>
        <p>รับส่วนลดขั้นบันไดสำหรับร้านค้าออนไลน์และหน้าร้าน จัดชุดไซส์ขายดี M–L เพิ่มได้</p>
      </div>
      <div class="step-card">
        <span class="step-num">TIER 03</span>
        <h3>เรทคู่ค้า 50–99 ตัว</h3>
        <p>ต้นทุนต่อตัวคุ้มค่าสูง พร้อมสิทธิ์อัปเดตรุ่นใหม่ก่อนใครและภาพสตูดิโอคลีนไร้ตัวหนังสือ</p>
      </div>
      <div class="step-card">
        <span class="step-num">TIER 04</span>
        <h3>ยกแพ็กโรงงาน 100+ ตัว</h3>
        <p>เรทราคาส่งระดับโรงงานโดยตรง รองรับการสั่งซ้ำต่อเนื่องและจัดส่งขนส่งเอกชนเหมาลัง</p>
      </div>
    </div>

    <div class="quote-layout">
      <div class="prose">
        <h2>มาตรฐานการจัดเตรียมและจัดส่ง</h2>
        <ul>
          <li><strong>คัด QC ก่อนแพ็กทุกตัว:</strong> ตรวจสอบซิป กระดุม ตะเข็บ และความถูกต้องของไซส์ก่อนจัดส่ง</li>
          <li><strong>คละไซส์ยืดหยุ่น:</strong> ไม่บังคับยกไซส์ที่ขายช้า สามารถแจ้งสัดส่วนเอวที่ขายดีในร้านคุณได้</li>
          <li><strong>จัดส่งทั่วประเทศไทย:</strong> รองรับพัสดุด่วนเอกชนและขนส่งเหมาลังส่งตรงถึงหน้าร้านทั้ง 77 จังหวัด</li>
          <li><strong>ความเป็นส่วนตัวปลอดภัย:</strong> รับข้อมูลและออกใบเสนอราคาผ่านแบบฟอร์มเข้ารหัส ไม่เปิดเผยข้อมูลลูกค้า</li>
        </ul>
      </div>
      <div>
        ${renderQuoteForm(env, { sourcePage: "/wholesale" })}
      </div>
    </div>
  </div>
</section>`;

  return renderLayout(
    env,
    {
      title: "เงื่อนไขขายส่งกางเกงยีนส์ เรทส่งโรงงาน คละแบบคละไซส์ | JeansProp",
      description:
        "รายละเอียดเงื่อนไขขายส่งกางเกงยีนส์ JeansProp รองรับตั้งแต่ 10 ตัวจนถึง 100+ ตัว คละแบบคละไซส์ได้ จัดส่งด่วนทั่วไทย ขอใบเสนอราคาส่งผ่านแบบฟอร์มได้ทันที",
      canonicalPath: "/wholesale",
      includeTurnstile: true,
      activeNav: "wholesale",
      schemas: [orgSchema(site, cdn), breadcrumbSchema(site, breadcrumbs), faqSchema(HOME_FAQS)],
    },
    categories,
    body
  );
}

export function renderAboutPage(env: Env, categories: CategoryRow[], reviews: ReviewRow[]): string {
  const site = env.SITE_URL.replace(/\/$/, "");
  const cdn = env.CDN_URL.replace(/\/$/, "");
  const breadcrumbs = [
    { name: "หน้าแรก", path: "/" },
    { name: "เกี่ยวกับเรา JeansProp", path: "/about" },
  ];

  const body = `
<section class="section" style="padding-top:34px;">
  <div class="container">
    <nav aria-label="Breadcrumb"><ol class="breadcrumbs"><li><a href="/">หน้าแรก</a></li><li aria-current="page">เกี่ยวกับเรา</li></ol></nav>

    <div class="hero-grid" style="margin-bottom:48px;">
      <div>
        <p class="section-kicker">OUR STORY • EST. 2018</p>
        <h1 class="section-title" style="margin-bottom:16px;">เกี่ยวกับ JeansProp — ศูนย์รวมขายส่งกางเกงยีนส์คุณภาพโรงงาน</h1>
        <p style="font-size:16.5px;color:var(--ink-700);margin:0 0 16px;">
          เริ่มต้นจากการจำหน่ายและ<strong>ขายส่งกางเกงยีนส์แฟชั่น</strong>ตั้งแต่ปี 2018 ด้วยความตั้งใจที่อยากให้พ่อค้าแม่ค้าและเจ้าของร้านเสื้อผ้าทั่วประเทศไทยสามารถเข้าถึงกางเกงยีนส์เนื้อผ้าคุณภาพดี แพทเทิร์นสวย และการตัดเย็บที่ได้มาตรฐานโรงงาน โดยไม่ต้องเสียเวลาและค่าเดินทางไปคัดของเอง
        </p>
        <p style="font-size:16px;color:var(--ink-700);margin:0 0 22px;">
          วันนี้ <strong>jeansprop.com</strong> กลับมาปรับโฉมใหม่ทั้งหมดด้วยระบบแคตตาล็อกดิจิทัลที่คัดกรองเฉพาะภาพสินค้าสะอาดตาไร้ตัวหนังสือรบกวน พร้อมระบบรับคำขอใบเสนอราคาขายส่งออนไลน์ที่ปลอดภัยและเป็นส่วนตัว จัดส่งจากศูนย์กระจายสินค้าในจังหวัดชลบุรีครอบคลุมทั่วประเทศไทย
        </p>
        <a class="btn btn-primary" href="/contact#quote-form">ติดต่อขอใบเสนอราคาส่ง</a>
      </div>

      <div class="hero-media">
        <img
          src="${cdn}/site/denim-craft-xl.webp"
          srcset="${cdn}/site/denim-craft-md.webp 768w, ${cdn}/site/denim-craft-xl.webp 1280w"
          sizes="(max-width: 960px) 94vw, 50vw"
          alt="มาตรฐานเนื้อผ้าเดนิมและการตัดเย็บกางเกงยีนส์ขายส่ง JeansProp"
          width="1280" height="714" fetchpriority="high" decoding="async">
      </div>
    </div>

    <div class="steps-grid" style="margin-bottom:48px;">
      <div class="step-card">
        <span class="step-num">QUALITY 01</span>
        <h3>คัดเนื้อผ้าเดนิมจริง</h3>
        <p>เลือกใช้ผ้าคอตตอนเดนิมและผ้ายืดเกรดคุณภาพ 11–14 oz ฟอกนุ่มสีสม่ำเสมอ ไม่บางไม่ย้วยง่าย</p>
      </div>
      <div class="step-card">
        <span class="step-num">QUALITY 02</span>
        <h3>แพทเทิร์นเพื่อคนไทย</h3>
        <p>คัดเฉพาะทรงที่เก็บเอวและสะโพกสวย ใส่สบายทั้งทรงกระบอก แบกกี้ สลิม และไซส์ใหญ่สาวอวบ</p>
      </div>
      <div class="step-card">
        <span class="step-num">QUALITY 03</span>
        <h3>ภาพสินค้าคลีนพร้อมขาย</h3>
        <p>ทุกรุ่นใช้ภาพสตูดิโอที่คัดกรองตัวหนังสือและลายน้ำออกทั้งหมด ช่วยให้ประเมินเนื้อผ้าได้ชัดเจน</p>
      </div>
      <div class="step-card">
        <span class="step-num">QUALITY 04</span>
        <h3>ความเป็นส่วนตัวสูง</h3>
        <p>รับข้อมูลลูกค้าและออกใบเสนอราคาส่งตรงผ่านระบบเว็บที่ปกป้องด้วย Cloudflare Turnstile</p>
      </div>
    </div>

    <h2 class="section-title" style="margin-bottom:20px;">รีวิวจากลูกค้าที่เคยสั่งซื้อกับเรา</h2>
    <div class="reviews-grid">
      ${reviews
        .map(
          (r) => `<div class="review-card">
        <div class="stars">${"★".repeat(r.rating)}</div>
        <p class="review-text">“${esc(r.review_text)}”</p>
        <div class="review-author">${esc(r.author_name)}<span class="review-source">${esc(r.source_label)}</span></div>
      </div>`
        )
        .join("")}
    </div>
  </div>
</section>`;

  return renderLayout(
    env,
    {
      title: "เกี่ยวกับเรา JeansProp — แหล่งขายส่งกางเกงยีนส์มาตรฐานโรงงานตั้งแต่ปี 2018",
      description:
        "รู้จัก JeansProp ศูนย์รวมขายส่งกางเกงยีนส์แฟชั่นคุณภาพโรงงานตั้งแต่ปี 2018 คัดเนื้อผ้าเดนิมมาตรฐาน แพทเทิร์นสวย พร้อมบริการจัดส่งทั่วประเทศไทย",
      canonicalPath: "/about",
      preloadHero: `${cdn}/site/denim-craft-xl.webp`,
      activeNav: "about",
      schemas: [orgSchema(site, cdn), breadcrumbSchema(site, breadcrumbs), aggregateRatingSchema(site, reviews)],
    },
    categories,
    body
  );
}

export function renderBlogIndexPage(
  env: Env,
  categories: CategoryRow[],
  articles: ArticleRow[]
): string {
  const site = env.SITE_URL.replace(/\/$/, "");
  const cdn = env.CDN_URL.replace(/\/$/, "");
  const breadcrumbs = [
    { name: "หน้าแรก", path: "/" },
    { name: "คู่มือขายส่งกางเกงยีนส์", path: "/blog" },
  ];

  const body = `
<section class="section" style="padding-top:34px;">
  <div class="container">
    <nav aria-label="Breadcrumb"><ol class="breadcrumbs"><li><a href="/">หน้าแรก</a></li><li aria-current="page">คู่มือขายส่งกางเกงยีนส์</li></ol></nav>
    <p class="section-kicker">DENIM WHOLESALE INSIGHTS</p>
    <h1 class="section-title" style="margin-bottom:10px;">คลังความรู้ &amp; คู่มือขายส่งกางเกงยีนส์ ปี 2026</h1>
    <p class="section-desc" style="margin-bottom:32px;">รวมบทความเจาะลึกสำหรับพ่อค้าแม่ค้ายีนส์ ตั้งแต่การเลือกผ้าเดนิม สัดส่วนไซส์ขายดี เทรนด์ทรงยีนส์ ไปจนถึงวิธีเลือกแหล่งส่งให้ได้กำไรยั่งยืน</p>

    <div class="article-grid">
      ${articles
        .map(
          (a) => `<article class="article-card">
        <a class="article-thumb" href="/blog/${esc(a.slug)}">
          <img src="${esc(a.cover_image)}" alt="${esc(a.cover_alt)}" width="480" height="300" loading="lazy" decoding="async">
        </a>
        <div class="article-body">
          <span class="article-tag">${esc(a.category_tag)}</span>
          <h2 class="article-title"><a href="/blog/${esc(a.slug)}">${esc(a.title_th)}</a></h2>
          <p class="article-excerpt">${esc(a.excerpt_th)}</p>
          <span class="article-meta">${esc(a.published_at.slice(0, 10))} • อ่าน ${a.reading_minutes} นาที</span>
        </div>
      </article>`
        )
        .join("")}
    </div>
  </div>
</section>`;

  return renderLayout(
    env,
    {
      title: "คู่มือขายส่งกางเกงยีนส์ บทความความรู้ผ้าเดนิม & เปิดร้านยีนส์ 2026 | JeansProp",
      description:
        "รวมบทความคู่มือขายส่งกางเกงยีนส์ การเลือกผ้าเดนิม ตารางไซส์มาตรฐานไทย และเทคนิคสั่งกางเกงยีนส์ขายส่งสำหรับพ่อค้าแม่ค้าออนไลน์และหน้าร้าน",
      canonicalPath: "/blog",
      activeNav: "blog",
      schemas: [orgSchema(site, cdn), breadcrumbSchema(site, breadcrumbs)],
    },
    categories,
    body
  );
}

export function renderArticleDetailPage(
  env: Env,
  categories: CategoryRow[],
  article: ArticleRow,
  recentArticles: ArticleRow[]
): string {
  const site = env.SITE_URL.replace(/\/$/, "");
  const cdn = env.CDN_URL.replace(/\/$/, "");
  let faqs: FaqItem[] = [];
  try {
    const parsed = JSON.parse(article.faq_json || "[]");
    if (Array.isArray(parsed)) faqs = parsed;
  } catch {}

  const breadcrumbs = [
    { name: "หน้าแรก", path: "/" },
    { name: "คู่มือขายส่งกางเกงยีนส์", path: "/blog" },
    { name: article.title_th, path: `/blog/${article.slug}` },
  ];

  const body = `
<article class="section" style="padding-top:30px;">
  <div class="container">
    <nav aria-label="Breadcrumb">
      <ol class="breadcrumbs">
        <li><a href="/">หน้าแรก</a></li>
        <li><a href="/blog">คู่มือขายส่ง</a></li>
        <li aria-current="page">${esc(article.title_th)}</li>
      </ol>
    </nav>

    <div style="max-width:820px;">
      <p class="section-kicker">${esc(article.category_tag)} • อัปเดต ${esc(article.published_at.slice(0, 10))} • อ่าน ${article.reading_minutes} นาที</p>
      <h1 class="section-title" style="margin-bottom:18px;">${esc(article.title_th)}</h1>
      <p style="font-size:17px;color:var(--ink-700);margin:0 0 24px;">${esc(article.excerpt_th)}</p>

      <div style="border-radius:var(--radius-lg);overflow:hidden;border:1px solid var(--border);margin-bottom:28px;aspect-ratio:16/9;background:var(--linen);">
        <img src="${esc(article.cover_image)}" alt="${esc(article.cover_alt)}" width="1200" height="675" fetchpriority="high" style="width:100%;height:100%;object-fit:cover;">
      </div>

      <div class="prose">${article.body_html}</div>

      ${
        faqs.length
          ? `<div style="margin-top:40px;">
              <h2 style="font-size:22px;color:var(--indigo-900);margin:0 0 14px;">คำถามที่พบบ่อย</h2>
              <div class="faq-list">
                ${faqs
                  .map(
                    (f) => `<details class="faq-item"><summary>${esc(f.q)}</summary><p class="faq-answer">${esc(f.a)}</p></details>`
                  )
                  .join("")}
              </div>
            </div>`
          : ""
      }

      <div style="margin-top:40px;padding:24px;background:var(--indigo-900);color:#fff;border-radius:var(--radius-md);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;">
        <div>
          <strong style="display:block;font-size:18px;margin-bottom:4px;">พร้อมรับตารางราคาขายส่งกางเกงยีนส์สำหรับร้านคุณ?</strong>
          <span style="font-size:14.5px;color:#cbd5e1;">คละแบบคละไซส์ได้ ส่งข้อมูลผ่านแบบฟอร์มออนไลน์ ปลอดภัยไร้สแปม</span>
        </div>
        <a class="btn btn-copper" href="/contact#quote-form">ขอใบเสนอราคาส่ง</a>
      </div>
    </div>
  </div>
</article>

${
  recentArticles.length
    ? `<section class="section section-linen">
  <div class="container">
    <h2 class="section-title" style="margin-bottom:22px;">บทความขายส่งยีนส์อื่นๆ ที่น่าสนใจ</h2>
    <div class="article-grid">
      ${recentArticles
        .slice(0, 4)
        .map(
          (a) => `<article class="article-card">
        <a class="article-thumb" href="/blog/${esc(a.slug)}"><img src="${esc(a.cover_image)}" alt="${esc(a.cover_alt)}" width="480" height="300" loading="lazy"></a>
        <div class="article-body">
          <span class="article-tag">${esc(a.category_tag)}</span>
          <h3 class="article-title"><a href="/blog/${esc(a.slug)}">${esc(a.title_th)}</a></h3>
        </div>
      </article>`
        )
        .join("")}
    </div>
  </div>
</section>`
    : ""
}`;

  return renderLayout(
    env,
    {
      title: article.meta_title,
      description: article.meta_description,
      canonicalPath: `/blog/${article.slug}`,
      ogImage: article.cover_image,
      ogType: "article",
      preloadHero: article.cover_image,
      activeNav: "blog",
      schemas: [
        orgSchema(site, cdn),
        breadcrumbSchema(site, breadcrumbs),
        articleSchema(site, article),
        faqSchema(faqs),
      ],
    },
    categories,
    body
  );
}

export function renderContactPage(env: Env, categories: CategoryRow[]): string {
  const site = env.SITE_URL.replace(/\/$/, "");
  const cdn = env.CDN_URL.replace(/\/$/, "");
  const breadcrumbs = [
    { name: "หน้าแรก", path: "/" },
    { name: "ติดต่อขอใบเสนอราคาส่ง", path: "/contact" },
  ];

  const body = `
<section class="section" style="padding-top:34px;">
  <div class="container">
    <nav aria-label="Breadcrumb"><ol class="breadcrumbs"><li><a href="/">หน้าแรก</a></li><li aria-current="page">ขอใบเสนอราคาขายส่ง</li></ol></nav>

    <div class="quote-layout">
      <div>
        <p class="section-kicker">PRIVATE WHOLESALE INQUIRY</p>
        <h1 class="section-title" style="margin-bottom:14px;">ขอใบเสนอราคาขายส่งกางเกงยีนส์</h1>
        <p style="font-size:16px;color:var(--ink-700);margin:0 0 22px;">
          เพื่อความเป็นส่วนตัวของลูกค้าและลดปัญหาข้อความรบกวนจากมิจฉาชีพ ทาง JeansProp รับข้อมูลการสั่งซื้อขายส่งทั้งหมดผ่านแบบฟอร์มออนไลน์ที่ปกป้องด้วย <strong>Cloudflare Turnstile</strong> เมื่อส่งข้อมูลแล้ว ทีมงานจะได้รับอีเมลแจ้งเตือนทันทีและติดต่อกลับตามช่องทางที่คุณสะดวก
        </p>

        <div class="steps-grid stack-always" style="gap:12px;">
          <div class="step-card" style="padding:18px;">
            <span class="step-num">PRIVACY FIRST</span>
            <h2 style="font-size:16px;margin:0 0 4px;">ไม่มีสแปม • ปลอดภัย 100%</h2>
            <p>ข้อมูลชื่อร้านและช่องทางติดต่อของคุณจะใช้เพื่อส่งใบเสนอราคาขายส่งและแคตตาล็อกเท่านั้น</p>
          </div>
          <div class="step-card" style="padding:18px;">
            <span class="step-num">FAST RESPONSE</span>
            <h2 style="font-size:16px;margin:0 0 4px;">ตอบกลับพร้อมตารางเรทส่งชัดเจน</h2>
            <p>แจ้งได้ทั้งกรณีเลือกรุ่นมาแล้ว หรือแจ้งงบประมาณและกลุ่มลูกค้าเพื่อให้ทีมงานจัดชุดคละทรงให้</p>
          </div>
          <div class="step-card" style="padding:18px;">
            <span class="step-num">NATIONWIDE SHIPPING</span>
            <h2 style="font-size:16px;margin:0 0 4px;">ศูนย์กระจายสินค้าชลบุรี — ส่งทั่วไทย</h2>
            <p>รองรับการจัดส่งพัสดุด่วนและขนส่งเอกชนทั่วประเทศทั้ง 77 จังหวัด</p>
          </div>
        </div>
      </div>

      <div>
        ${renderQuoteForm(env, { sourcePage: "/contact" })}
      </div>
    </div>
  </div>
</section>`;

  return renderLayout(
    env,
    {
      title: "ติดต่อขอใบเสนอราคาขายส่งกางเกงยีนส์ | JeansProp",
      description:
        "ส่งคำขอใบเสนอราคาขายส่งกางเกงยีนส์และแคตตาล็อกสินค้ากับ JeansProp ผ่านแบบฟอร์มออนไลน์ปลอดภัยด้วย Cloudflare Turnstile พร้อมทีมงานติดต่อกลับโดยตรง",
      canonicalPath: "/contact",
      includeTurnstile: true,
      activeNav: "contact",
      schemas: [orgSchema(site, cdn), breadcrumbSchema(site, breadcrumbs)],
    },
    categories,
    body
  );
}

export function renderNotFoundPage(env: Env, categories: CategoryRow[], requestedPath: string): string {
  const body = `
<section class="section" style="text-align:center;padding-block:72px;">
  <div class="container" style="max-width:620px;">
    <p class="section-kicker">HTTP 404 • PAGE NOT FOUND</p>
    <h1 class="section-title" style="margin-bottom:12px;">ไม่พบหน้าที่คุณกำลังค้นหา</h1>
    <p style="color:var(--ink-700);margin:0 0 24px;">
      หน้า <code>${esc(requestedPath)}</code> อาจถูกย้ายไปยังโครงสร้างใหม่ของ JeansProp แล้ว คุณสามารถเลือกชมแคตตาล็อกกางเกงยีนส์ขายส่งหรือขอใบเสนอราคาได้ทันที
    </p>
    <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px;">
      <a class="btn btn-primary" href="/catalog">ดูแคตตาล็อกกางเกงยีนส์</a>
      <a class="btn btn-copper" href="/contact#quote-form">ขอใบเสนอราคาส่ง</a>
      <a class="btn btn-outline" href="/">กลับหน้าแรก</a>
    </div>
  </div>
</section>`;

  return renderLayout(
    env,
    {
      title: "ไม่พบหน้านี้ (404) | JeansProp ขายส่งกางเกงยีนส์",
      description: "ไม่พบหน้าที่ค้นหา กรุณาเลือกชมแคตตาล็อกขายส่งกางเกงยีนส์ที่ JeansProp",
      canonicalPath: "/",
      noindex: true,
    },
    categories,
    body
  );
}

export function renderAdminPage(
  env: Env,
  authed: boolean,
  data?: {
    leads: InquiryRow[];
    feeds: FeedSourceRow[];
    logs: IngestionLogRow[];
    redirects: LegacyRedirectRow[];
    hits: Array<{ path: string; hit_count: number; referer: string; last_seen_at: string }>;
    counts: { products: number; articles: number; leads: number; rejectedText: number };
    cronStatus?: {
      lastFeedSync: Record<string, unknown> | null;
      lastArticleGen: Record<string, unknown> | null;
    };
  }
): string {
  if (!authed || !data) {
    return `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>JeansProp Admin Console</title><link rel="stylesheet" href="/assets/styles.css"></head>
<body style="padding:40px 18px;">
  <div class="form-card" style="max-width:420px;margin:60px auto;">
    <p class="section-kicker">JEANSPROP OPERATIONS</p>
    <h1 style="margin:0 0 12px;font-size:22px;color:var(--indigo-900);">เข้าสู่ระบบหลังบ้าน</h1>
    <form method="post" action="/admin/login" class="form-grid">
      <div class="field">
        <label for="tok">Admin Token</label>
        <input id="tok" name="token" type="password" required autocomplete="current-password">
      </div>
      <button type="submit" class="btn btn-primary btn-full">เข้าสู่ระบบ</button>
    </form>
  </div>
</body></html>`;
  }

  const enabledFeedsCount = data.feeds.filter((f) => f.enabled === 1).length;
  const lastFeedSyncAt = String(data.cronStatus?.lastFeedSync?.ranAt || "รอการทำงานรอบถัดไป / กดรันทันที");
  const lastArticleAt = String(data.cronStatus?.lastArticleGen?.ranAt || "รอวันอังคาร/ศุกร์ 09:00 น. (ICT)");

  return `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>JeansProp Admin &amp; Auto-Source Console</title><link rel="stylesheet" href="/assets/styles.css"></head>
<body style="padding-bottom:40px;">
<header class="site-header"><div class="container header-inner">
  <a class="brand" href="/admin"><span class="brand-mark">JP</span><span>JeansProp Admin</span></a>
  <div style="display:flex;gap:8px;flex-wrap:wrap;">
    <button type="button" id="test-email-btn" class="btn btn-outline btn-sm">ทดสอบอีเมล</button>
    <button type="button" id="ping-indexnow-btn" class="btn btn-outline btn-sm">Ping IndexNow</button>
    <a class="btn btn-outline btn-sm" href="/" target="_blank">ดูหน้าเว็บ</a>
    <form method="post" action="/admin/logout"><button class="btn btn-ghost btn-sm" type="submit">ออก</button></form>
  </div>
</div></header>

<main class="container" style="padding-block:24px;">
  <div id="global-admin-msg" class="form-status" style="margin-bottom:16px;"></div>

  <div class="steps-grid" style="margin-bottom:20px;">
    <div class="step-card"><span class="step-num">PRODUCTS</span><div class="metric-val">${data.counts.products}</div><span class="metric-lbl">รุ่นสินค้าขายส่งออนไลน์</span></div>
    <div class="step-card"><span class="step-num">ACTIVE FEEDS</span><div class="metric-val">${enabledFeedsCount} / ${data.feeds.length}</div><span class="metric-lbl">ฟีด Auto-Sync ที่เปิดใช้งาน</span></div>
    <div class="step-card"><span class="step-num">LEADS</span><div class="metric-val">${data.counts.leads}</div><span class="metric-lbl">ใบขอราคาส่งทั้งหมด</span></div>
    <div class="step-card"><span class="step-num">TEXT FILTERED</span><div class="metric-val">${data.counts.rejectedText}</div><span class="metric-lbl">รูปติดตัวหนังสือที่คัดทิ้งอัตโนมัติ</span></div>
  </div>

  <div class="form-card" style="margin-bottom:24px;padding:18px 22px;">
    <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between;">
      <div>
        <span class="pill-badge pill-ok">Cloudflare Cron Triggers Active</span>
        <div style="font-size:13.5px;color:var(--ink-700);margin-top:6px;">
          <strong>1) Auto Feed Sync</strong> (<code>0 */6 * * *</code> ทุก 6 ชม.): รันล่าสุด <code>${esc(lastFeedSyncAt)}</code><br>
          <strong>2) Auto SEO Article</strong> (<code>0 2 * * 2,5</code> อังคาร &amp; ศุกร์ 09:00 น.): รันล่าสุด <code>${esc(lastArticleAt)}</code>
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" id="run-sync-btn" class="btn btn-copper btn-sm">รัน Auto-Sync ฟีดตอนนี้</button>
        <button type="button" id="run-article-btn" class="btn btn-primary btn-sm">สร้างบทความ SEO ทันที</button>
      </div>
    </div>
  </div>

  <div class="form-card" style="margin-bottom:24px;overflow-x:auto;">
    <h2 style="margin:0 0 12px;font-size:18px;">รายการฟีด Auto-Source (Shopee / Lazada / Google Sheets CSV)</h2>
    <table class="spec-table" style="margin:0;">
      <thead><tr><th>ชื่อฟีด / URL</th><th>แพลตฟอร์ม</th><th>สถานะ</th><th>สถิติ</th><th>รันล่าสุด</th><th>จัดการ</th></tr></thead>
      <tbody>
        ${
          data.feeds.length
            ? data.feeds
                .map(
                  (f) => `<tr>
              <td><strong>${esc(f.name)}</strong><br><small style="word-break:break-all;color:var(--ink-500);">${esc(f.feed_url)}</small></td>
              <td><code>${esc(f.platform)}</code><br><small>${esc(f.default_category)}</small></td>
              <td><span class="pill-badge ${f.enabled ? "pill-ok" : "pill-muted"}">${f.enabled ? "เปิด Auto" : "ปิดไว้"}</span><br><small>${esc(f.last_status)}</small></td>
              <td>นำเข้า: <strong>${f.items_imported}</strong><br>คัดออก (ตัวอักษร): <strong>${f.items_rejected_text}</strong></td>
              <td><small>${esc(f.last_synced_at || "-")}</small></td>
              <td style="white-space:nowrap;">
                <button type="button" class="btn btn-outline btn-sm" style="min-height:34px;padding:4px 10px;font-size:12.5px;" data-toggle-feed="${f.id}" data-next="${f.enabled ? 0 : 1}">${f.enabled ? "หยุด" : "เปิด Auto"}</button>
                <button type="button" class="btn btn-ghost btn-sm" style="min-height:34px;padding:4px 10px;font-size:12.5px;color:var(--danger);" data-delete-feed="${f.id}">ลบ</button>
              </td>
            </tr>`
                )
                .join("")
            : `<tr><td colspan="6" style="color:var(--ink-500);">ยังไม่มีฟีด — เพิ่มฟีด Shopee/Lazada/Google Sheets CSV ด้านล่างได้เลยครับ</td></tr>`
        }
      </tbody>
    </table>
  </div>

  <div class="quote-layout" style="margin-bottom:28px;">
    <div class="form-card">
      <h2 style="margin:0 0 8px;font-size:18px;">1. เพิ่มฟีดอัตโนมัติ (JSON / CSV / Google Sheets / RSS)</h2>
      <p style="margin:0 0 14px;font-size:13.5px;color:var(--ink-500);">วาง URL ฟีด Shopee Affiliate, Lazada, หรือ Google Sheets (Publish to CSV) ระบบจะดึงอัตโนมัติทุก 6 ชม. คัดกรองรูปไร้ตัวหนังสือด้วย AI Vision และเจนภาพสตูดิโอใหม่ลง R2</p>
      <form id="add-feed-form" class="form-grid">
        <div class="field"><label>ชื่อฟีด</label><input name="name" required placeholder="เช่น Shopee Affiliate Jeans Feed"></div>
        <div class="form-grid form-grid-2">
          <div class="field"><label>แพลตฟอร์ม</label><select name="platform"><option value="shopee">Shopee</option><option value="lazada">Lazada</option><option value="google_sheets">Google Sheets CSV</option><option value="json_feed">JSON / XML Feed</option></select></div>
          <div class="field"><label>หมวดหมู่เริ่มต้น</label><select name="default_category"><option value="womens-jeans">ยีนส์ผู้หญิง</option><option value="straight-leg">ขากระบอก/แบกกี้</option><option value="distressed-jeans">แต่งขาด/ปักลาย</option><option value="plus-size">สาวอวบไซส์ใหญ่</option><option value="shorts-skirts">ขาสั้น/กระโปรง</option><option value="mens-jeans">ยีนส์ผู้ชาย</option></select></div>
        </div>
        <div class="field"><label>Feed URL (รองรับ https://...)</label><input name="feed_url" type="url" required placeholder="https://..."></div>
        <button type="submit" class="btn btn-primary btn-sm">บันทึกและเปิดใช้งาน Auto-Sync</button>
        <div id="feed-msg" class="form-status"></div>
      </form>
    </div>

    <div class="form-card">
      <h2 style="margin:0 0 8px;font-size:18px;">2. นำเข้าแบบ Bulk CSV/JSON หรือทีละรายการ</h2>
      <form id="ingest-one-form" class="form-grid" style="margin-bottom:18px;">
        <div class="field"><label>ชื่อสินค้าต้นทาง (จาก Shopee/Lazada)</label><input name="title" required placeholder="เช่น กางเกงยีนส์ขากระบอกเอวสูง ผ้าไม่ยืด"></div>
        <div class="field"><label>ลิงก์รูปสินค้าต้นทาง (Image URL)</label><input name="image_url" type="url" required placeholder="https://..."></div>
        <div class="form-grid form-grid-2">
          <div class="field"><label>แพลตฟอร์ม</label><select name="platform"><option value="shopee">Shopee</option><option value="lazada">Lazada</option></select></div>
          <div class="field"><label>ลิงก์สินค้าต้นทาง (ถ้ามี)</label><input name="source_url" type="url" placeholder="https://shopee.co.th/..."></div>
        </div>
        <button type="submit" class="btn btn-copper btn-sm">ตรวจด้วย AI Vision &amp; เจนภาพสตูดิโอใหม่</button>
        <div id="ingest-msg" class="form-status"></div>
      </form>

      <hr style="border:0;border-top:1px solid var(--border);margin:14px 0;">
      <form id="bulk-import-form" class="form-grid">
        <div class="field">
          <label>วางข้อมูล CSV หรือ JSON จาก Shopee/Lazada Export (รันทีละ 5 รายการ)</label>
          <textarea name="payload" rows="3" required placeholder="title,image_url,url&#10;กางเกงยีนส์เอวสูง,https://...,https://shopee.co.th/..."></textarea>
        </div>
        <div class="form-grid form-grid-2">
          <div class="field"><select name="platform"><option value="shopee">Shopee</option><option value="lazada">Lazada</option></select></div>
          <div class="field"><select name="default_category"><option value="womens-jeans">ยีนส์ผู้หญิง</option><option value="straight-leg">ขากระบอก/แบกกี้</option><option value="distressed-jeans">แต่งขาด/ปักลาย</option><option value="plus-size">สาวอวบไซส์ใหญ่</option><option value="shorts-skirts">ขาสั้น/กระโปรง</option><option value="mens-jeans">ยีนส์ผู้ชาย</option></select></div>
        </div>
        <button type="submit" class="btn btn-outline btn-sm">นำเข้าแบบ Bulk (AI คัดรูป + เจนภาพใหม่)</button>
        <div id="bulk-msg" class="form-status"></div>
      </form>
    </div>
  </div>

  <div class="form-card" style="margin-bottom:24px;overflow-x:auto;">
    <h2 style="margin:0 0 12px;font-size:18px;">คำขอใบเสนอราคาส่งล่าสุด (ส่งเข้า ${esc(env.LEAD_TO_EMAIL)})</h2>
    <table class="spec-table" style="margin:0;">
      <thead><tr><th>Ref / เวลา</th><th>ลูกค้า / ร้าน</th><th>ช่องทางติดต่อ</th><th>จำนวน</th><th>รุ่นที่เลือก &amp; ข้อความ</th><th>Email</th></tr></thead>
      <tbody>
        ${
          data.leads.length
            ? data.leads
                .map(
                  (l) => `<tr>
              <td><strong>${esc(l.ref_code)}</strong><br><small>${esc(l.created_at)}</small></td>
              <td>${esc(l.customer_name)}<br><small>${esc(l.business_type)}</small></td>
              <td><strong>${esc(l.contact_channel)}</strong><br>${esc(l.contact_value)}<br><small>${esc(l.customer_email)}</small></td>
              <td>${esc(l.quantity_tier)}</td>
              <td><small>${esc(l.selected_items_json)}</small><br>${esc(l.message)}</td>
              <td>${esc(l.email_status)}</td>
            </tr>`
                )
                .join("")
            : `<tr><td colspan="6" style="color:var(--ink-500);">ยังไม่มีคำขอใบเสนอราคา</td></tr>`
        }
      </tbody>
    </table>
  </div>

  <div class="form-card" style="margin-bottom:24px;overflow-x:auto;">
    <h2 style="margin:0 0 12px;font-size:18px;">บันทึก AI Vision Text-Overlay Filter &amp; Auto-Source Logs</h2>
    <table class="spec-table" style="margin:0;">
      <thead><tr><th>เวลา</th><th>ต้นทาง</th><th>ผลการตรวจภาพ (AI Vision)</th><th>การดำเนินการ</th><th>ลิงก์ใหม่</th></tr></thead>
      <tbody>
        ${
          data.logs.length
            ? data.logs
                .map(
                  (g) => `<tr>
              <td><small>${esc(g.created_at)}</small></td>
              <td>[${esc(g.platform)}] ${esc(g.source_title)}</td>
              <td>Text Overlay: <strong>${g.vision_has_text ? "พบตัวหนังสือ (คัดทิ้ง)" : "คลีนไม่มีตัวหนังสือ"}</strong><br><small>${esc(g.vision_reason)}</small></td>
              <td><code>${esc(g.action_taken)}</code></td>
              <td>${g.product_slug ? `<a href="/products/${esc(g.product_slug)}" target="_blank">/products/${esc(g.product_slug)}</a>` : "-"}</td>
            </tr>`
                )
                .join("")
            : `<tr><td colspan="5" style="color:var(--ink-500);">ยังไม่มีประวัติการดึงฟีด</td></tr>`
        }
      </tbody>
    </table>
  </div>

  <div class="quote-layout">
    <div class="form-card" style="overflow-x:auto;">
      <h2 style="margin:0 0 12px;font-size:18px;">Legacy 301 Redirects (${data.redirects.length} ลิงก์เดิม)</h2>
      <table class="spec-table" style="margin:0;">
        <thead><tr><th>Path เดิม</th><th>ปลายทางใหม่ (301)</th><th>Hits</th></tr></thead>
        <tbody>
          ${data.redirects.map((r) => `<tr><td><code>${esc(r.source_path)}</code></td><td><code>${esc(r.target_path)}</code></td><td>${r.hit_count}</td></tr>`).join("")}
        </tbody>
      </table>
    </div>
    <div class="form-card" style="overflow-x:auto;">
      <h2 style="margin:0 0 12px;font-size:18px;">Edge 404 Legacy-Link Radar</h2>
      <table class="spec-table" style="margin:0;">
        <thead><tr><th>Path ที่ถูกเรียก</th><th>Hits</th><th>Referer</th></tr></thead>
        <tbody>
          ${
            data.hits.length
              ? data.hits.map((h) => `<tr><td><code>${esc(h.path)}</code></td><td>${h.hit_count}</td><td><small>${esc(h.referer || "-")}</small></td></tr>`).join("")
              : `<tr><td colspan="3" style="color:var(--ink-500);">ยังไม่มี 404 path ที่ถูกเรียก</td></tr>`
          }
        </tbody>
      </table>
    </div>
  </div>
</main>
<script>
async function reqJson(method, url, body, msgEl) {
  msgEl.className = "form-status";
  msgEl.textContent = "กำลังประมวลผล...";
  msgEl.style.display = "block";
  const r = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  msgEl.className = "form-status " + (r.ok && d.ok !== false ? "ok" : "err");
  msgEl.textContent = JSON.stringify(d, null, 2);
  return { ok: r.ok && d.ok !== false, data: d };
}
const globalMsg = document.getElementById("global-admin-msg");
document.getElementById("add-feed-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = Object.fromEntries(new FormData(e.target).entries());
  const res = await reqJson("POST", "/api/admin/feeds", fd, document.getElementById("feed-msg"));
  if (res.ok) setTimeout(() => location.reload(), 900);
});
document.getElementById("run-sync-btn").addEventListener("click", () => {
  reqJson("POST", "/api/admin/sync-feeds", {}, globalMsg);
});
document.getElementById("run-article-btn").addEventListener("click", () => {
  reqJson("POST", "/api/admin/generate-article", {}, globalMsg);
});
document.getElementById("test-email-btn").addEventListener("click", () => {
  reqJson("POST", "/api/admin/test-email", {}, globalMsg);
});
document.getElementById("ping-indexnow-btn").addEventListener("click", () => {
  reqJson("POST", "/api/admin/ping-indexnow", {}, globalMsg);
});
document.getElementById("ingest-one-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const fd = Object.fromEntries(new FormData(e.target).entries());
  reqJson("POST", "/api/admin/ingest-item", fd, document.getElementById("ingest-msg"));
});
document.getElementById("bulk-import-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const fd = Object.fromEntries(new FormData(e.target).entries());
  reqJson("POST", "/api/admin/import-bulk", fd, document.getElementById("bulk-msg"));
});
document.querySelectorAll("[data-toggle-feed]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const id = btn.getAttribute("data-toggle-feed");
    const enabled = Number(btn.getAttribute("data-next"));
    const res = await reqJson("PATCH", "/api/admin/feeds/" + id, { enabled }, globalMsg);
    if (res.ok) location.reload();
  });
});
document.querySelectorAll("[data-delete-feed]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    if (!confirm("ต้องการลบฟีดนี้ใช่ไหม?")) return;
    const id = btn.getAttribute("data-delete-feed");
    const res = await reqJson("DELETE", "/api/admin/feeds/" + id, null, globalMsg);
    if (res.ok) location.reload();
  });
});
</script>
</body></html>`;
}
