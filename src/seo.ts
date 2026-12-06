import type { ArticleRow, CategoryRow, Env, FaqItem, ProductRow, ReviewRow } from "./types";

export function escXml(s: string): string {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function safeJsonLd(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
}

export function orgSchema(siteUrl: string, cdnUrl: string): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": ["Organization", "ClothingStore"],
    "@id": `${siteUrl}/#organization`,
    name: "JeansProp ขายส่งกางเกงยีนส์",
    alternateName: ["JeansProp", "ขายส่งกางเกงยีนส์ JeansProp"],
    url: siteUrl,
    logo: `${siteUrl}/favicon.svg`,
    image: `${cdnUrl}/site/og-cover.jpg`,
    description:
      "แหล่งขายส่งกางเกงยีนส์คุณภาพโรงงาน คละแบบคละไซส์ พร้อมส่งทั่วประเทศไทย สำหรับพ่อค้าแม่ค้า ร้านค้าออนไลน์ และเจ้าของแบรนด์",
    foundingDate: "2018-06-23",
    areaServed: {
      "@type": "Country",
      name: "Thailand",
    },
    address: {
      "@type": "PostalAddress",
      addressRegion: "ชลบุรี",
      addressCountry: "TH",
    },
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "sales",
        url: `${siteUrl}/contact`,
        availableLanguage: ["Thai", "English"],
        areaServed: "TH",
      },
    ],
  };
}

export function websiteSchema(siteUrl: string): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    url: siteUrl,
    name: "JeansProp ขายส่งกางเกงยีนส์",
    inLanguage: "th-TH",
    publisher: { "@id": `${siteUrl}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/catalog?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbSchema(
  siteUrl: string,
  items: Array<{ name: string; path: string }>
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.path.startsWith("http") ? item.path : `${siteUrl}${item.path}`,
    })),
  };
}

export function faqSchema(faqs: FaqItem[]): Record<string, unknown> | null {
  if (!faqs.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.a,
      },
    })),
  };
}

/**
 * Quote-only B2B Product Schema (no invented/fake prices; clean Rich Results compliant)
 */
export function productSchema(
  siteUrl: string,
  product: ProductRow,
  category?: CategoryRow | null
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${siteUrl}/products/${product.slug}#product`,
    sku: product.sku,
    name: product.title_th,
    description: product.description_th,
    image: [product.image_url],
    brand: {
      "@type": "Brand",
      name: "JeansProp",
    },
    category: category?.name_th || "ขายส่งกางเกงยีนส์",
    material: product.fabric_spec || "Cotton Denim",
    color: product.wash_color || undefined,
    url: `${siteUrl}/products/${product.slug}`,
    additionalProperty: [
      { "@type": "PropertyValue", name: "ทรงกางเกง", value: product.fit_type },
      { "@type": "PropertyValue", name: "ไซส์ที่มีจำหน่าย", value: product.sizes_available },
      { "@type": "PropertyValue", name: "รูปแบบการจำหน่าย", value: "ขายส่ง (ขอใบเสนอราคาผ่านหน้าเว็บ)" },
    ],
    manufacturer: { "@id": `${siteUrl}/#organization` },
  };
}

export function itemListSchema(
  siteUrl: string,
  name: string,
  products: ProductRow[]
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${siteUrl}/products/${p.slug}`,
      name: p.title_th,
      image: p.image_url,
    })),
  };
}

export function articleSchema(siteUrl: string, article: ArticleRow): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${siteUrl}/blog/${article.slug}#article`,
    headline: article.title_th,
    description: article.meta_description,
    image: [article.cover_image],
    datePublished: article.published_at,
    dateModified: article.updated_at || article.published_at,
    inLanguage: "th-TH",
    author: { "@id": `${siteUrl}/#organization` },
    publisher: { "@id": `${siteUrl}/#organization` },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${siteUrl}/blog/${article.slug}`,
    },
  };
}

export function aggregateRatingSchema(
  siteUrl: string,
  reviews: ReviewRow[]
): Record<string, unknown> | null {
  if (!reviews.length) return null;
  const avg = (reviews.reduce((acc, r) => acc + (r.rating || 5), 0) / reviews.length).toFixed(1);
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${siteUrl}/#organization`,
    name: "JeansProp ขายส่งกางเกงยีนส์",
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: avg,
      reviewCount: String(reviews.length),
      bestRating: "5",
      worstRating: "1",
    },
  };
}

export function buildRobotsTxt(siteUrl: string): string {
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api/",
    "",
    "# 2026 AI Search & Answer Engines (GEO)",
    "User-agent: GPTBot",
    "Allow: /",
    "User-agent: ClaudeBot",
    "Allow: /",
    "User-agent: PerplexityBot",
    "Allow: /",
    "User-agent: Google-Extended",
    "Allow: /",
    "",
    `Sitemap: ${siteUrl}/sitemap.xml`,
    `# LLMs Index: ${siteUrl}/llms.txt`,
  ].join("\n");
}

export function buildLlmsTxt(
  siteUrl: string,
  categories: CategoryRow[],
  products: ProductRow[],
  articles: ArticleRow[]
): string {
  const lines = [
    "# JeansProp — ขายส่งกางเกงยีนส์ ราคาโรงงาน (jeansprop.com)",
    "",
    "> แหล่งขายส่งกางเกงยีนส์แฟชั่นและยีนส์คุณภาพโรงงานตั้งแต่ปี 2018 คัดเกรดเนื้อผ้าและแพทเทิร์นสำหรับพ่อค้าแม่ค้า ร้านค้าออนไลน์ และเจ้าของแบรนด์ จัดส่งทั่วประเทศไทย รับขอใบเสนอราคาขายส่งผ่านแบบฟอร์มออนไลน์อย่างเป็นส่วนตัว",
    "",
    "## หน้าสำคัญ (Core Pages)",
    `- [หน้าแรก ขายส่งกางเกงยีนส์](${siteUrl}/)`,
    `- [แคตตาล็อกกางเกงยีนส์ขายส่งทั้งหมด](${siteUrl}/catalog)`,
    `- [เงื่อนไขขายส่งและขอใบเสนอราคา](${siteUrl}/wholesale)`,
    `- [เกี่ยวกับเรา JeansProp](${siteUrl}/about)`,
    `- [ติดต่อขอใบเสนอราคาขายส่ง](${siteUrl}/contact)`,
    `- [คลังความรู้พ่อค้าแม่ค้ายีนส์](${siteUrl}/blog)`,
    "",
    "## หมวดหมู่สินค้าขายส่ง (Wholesale Categories)",
    ...categories.map((c) => `- [${c.name_th}](${siteUrl}/category/${c.slug}): ${c.intro_th}`),
    "",
    "## รุ่นสินค้าขายส่งแนะนำ (Featured Products — Quote-Only)",
    ...products.slice(0, 20).map(
      (p) => `- [${p.title_th} (${p.sku})](${siteUrl}/products/${p.slug}): ${p.fit_type} | ${p.fabric_spec}`
    ),
    "",
    "## บทความและคู่มือขายส่งกางเกงยีนส์ (SEO Guides)",
    ...articles.map((a) => `- [${a.title_th}](${siteUrl}/blog/${a.slug}): ${a.excerpt_th}`),
  ];
  return lines.join("\n");
}

export async function pingIndexNow(env: Env, urls: string[]): Promise<void> {
  if (!env.INDEXNOW_KEY || !urls.length) return;
  try {
    const host = new URL(env.SITE_URL).host;
    await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host,
        key: env.INDEXNOW_KEY,
        keyLocation: `${env.SITE_URL}/${env.INDEXNOW_KEY}.txt`,
        urlList: urls.slice(0, 100),
      }),
    });
  } catch (err) {
    console.error(JSON.stringify({ event: "indexnow_error", message: String(err) }));
  }
}
