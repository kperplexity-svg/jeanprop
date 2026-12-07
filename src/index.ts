import { Hono } from "hono";
import {
  generateNextSeoArticle,
  getSampleFeedPayload,
  ingestBulkPayload,
  ingestCandidateItem,
  normalizeFeedUrl,
  syncAllEnabledFeeds,
} from "./autopilot";
import { sendLeadEmail } from "./email";
import {
  renderAboutPage,
  renderAdminPage,
  renderArticleDetailPage,
  renderBlogIndexPage,
  renderCatalogPage,
  renderContactPage,
  renderHomePage,
  renderNotFoundPage,
  renderProductDetailPage,
  renderWholesalePage,
} from "./pages";
import { buildLlmsTxt, buildRobotsTxt, escXml, pingIndexNow } from "./seo";
import { timingSafeEqual, verifyTurnstile } from "./turnstile";
import type {
  ArticleRow,
  CategoryRow,
  Env,
  FeedSourceRow,
  IngestionLogRow,
  InquiryRow,
  LegacyRedirectRow,
  ProductRow,
  ReviewRow,
} from "./types";

const app = new Hono<{ Bindings: Env }>();

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
};

function htmlResp(html: string, status = 200, cacheSec = 300): Response {
  const headers = new Headers({
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control":
      cacheSec > 0
        ? `public, max-age=60, s-maxage=${cacheSec}, stale-while-revalidate=86400`
        : "no-store",
    ...SECURITY_HEADERS,
  });
  return new Response(html, { status, headers });
}

async function getCategories(env: Env): Promise<CategoryRow[]> {
  const { results } = await env.DB.prepare(
    `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_slug = c.slug AND p.status = 'published') AS product_count
     FROM categories c WHERE c.active = 1 ORDER BY c.sort_order ASC`
  ).all<CategoryRow>();
  return results || [];
}

async function isAdminAuthorized(req: Request, env: Env): Promise<boolean> {
  if (!env.ADMIN_TOKEN) return false;
  const auth = req.headers.get("Authorization") || "";
  if (auth.startsWith("Bearer ")) {
    return timingSafeEqual(auth.slice(7).trim(), env.ADMIN_TOKEN);
  }
  const cookie = req.headers.get("Cookie") || "";
  const m = cookie.match(/(?:^|;\s*)jp_admin=([^;]+)/);
  if (m && m[1]) {
    return timingSafeEqual(decodeURIComponent(m[1]), env.ADMIN_TOKEN);
  }
  return false;
}

// 1. Canonical Host + Legacy 301 Redirect Middleware
app.use("*", async (c, next) => {
  const url = new URL(c.req.url);

  // Force apex https://jeansprop.com (301 from www.jeansprop.com or http://)
  if (url.hostname === "www.jeansprop.com") {
    url.hostname = "jeansprop.com";
    url.protocol = "https:";
    return c.redirect(url.toString(), 301);
  }

  // Strip trailing slash (except root) for canonical cleanliness
  if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
    url.pathname = url.pathname.replace(/\/+$/, "");
    return c.redirect(url.toString(), 301);
  }

  // Check Legacy Redirects table (covers all 12 GBP /posts/* URLs + aliases)
  const pathLower = url.pathname.toLowerCase();
  if (
    pathLower.startsWith("/posts") ||
    pathLower === "/updates" ||
    pathLower === "/gallery" ||
    pathLower === "/services" ||
    pathLower === "/products"
  ) {
    const exact = await c.env.DB.prepare(
      `SELECT id, target_path, status_code FROM legacy_redirects WHERE source_path = ? LIMIT 1`
    )
      .bind(url.pathname)
      .first<LegacyRedirectRow>();

    if (exact) {
      c.executionCtx.waitUntil(
        c.env.DB.prepare(
          `UPDATE legacy_redirects SET hit_count = hit_count + 1, last_hit_at = datetime('now') WHERE id = ?`
        )
          .bind(exact.id)
          .run()
      );
      return c.redirect(`${c.env.SITE_URL.replace(/\/$/, "")}${exact.target_path}`, 301);
    }

    // Wildcard fallback for any unseen GBP /posts/<other> URLs + record in Legacy Radar
    if (pathLower.startsWith("/posts/")) {
      c.executionCtx.waitUntil(
        c.env.DB.prepare(
          `INSERT INTO legacy_hits (path, query_sample, referer, user_agent, hit_count)
           VALUES (?, ?, ?, ?, 1)
           ON CONFLICT(path) DO UPDATE SET hit_count = hit_count + 1, last_seen_at = datetime('now'), referer = COALESCE(NULLIF(excluded.referer, ''), legacy_hits.referer)`
        )
          .bind(
            url.pathname.slice(0, 250),
            url.search.slice(0, 120),
            (c.req.header("referer") || "").slice(0, 250),
            (c.req.header("user-agent") || "").slice(0, 200)
          )
          .run()
      );
      return c.redirect(`${c.env.SITE_URL.replace(/\/$/, "")}/catalog`, 301);
    }
  }

  await next();
});

// 2. SEO, Favicon & Machine Discovery Endpoints
app.get("/favicon.ico", (c) => c.redirect("/favicon.svg", 301));

app.get("/robots.txt", (c) => {
  return new Response(buildRobotsTxt(c.env.SITE_URL.replace(/\/$/, "")), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
});

app.get("/llms.txt", async (c) => {
  const [categories, productsRes, articlesRes] = await Promise.all([
    getCategories(c.env),
    c.env.DB.prepare(`SELECT * FROM products WHERE status = 'published' ORDER BY featured DESC, id ASC`).all<ProductRow>(),
    c.env.DB.prepare(`SELECT * FROM articles WHERE status = 'published' ORDER BY published_at DESC`).all<ArticleRow>(),
  ]);
  const text = buildLlmsTxt(
    c.env.SITE_URL.replace(/\/$/, ""),
    categories,
    productsRes.results || [],
    articlesRes.results || []
  );
  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=1800" },
  });
});

// Dynamic IndexNow verification key file
app.get("/:keyFile", async (c, next) => {
  const kf = c.req.param("keyFile");
  if (c.env.INDEXNOW_KEY && kf === `${c.env.INDEXNOW_KEY}.txt`) {
    return new Response(c.env.INDEXNOW_KEY, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" },
    });
  }
  return next();
});

// Dynamic Sitemap Index & Child Sitemaps (including Image Sitemap)
app.get("/sitemap.xml", (c) => {
  const site = c.env.SITE_URL.replace(/\/$/, "");
  const now = new Date().toISOString().slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>${site}/sitemap-pages.xml</loc><lastmod>${now}</lastmod></sitemap>
  <sitemap><loc>${site}/sitemap-products.xml</loc><lastmod>${now}</lastmod></sitemap>
  <sitemap><loc>${site}/sitemap-blog.xml</loc><lastmod>${now}</lastmod></sitemap>
</sitemapindex>`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=1800" },
  });
});

app.get("/sitemap-pages.xml", async (c) => {
  const site = c.env.SITE_URL.replace(/\/$/, "");
  const categories = await getCategories(c.env);
  const now = new Date().toISOString().slice(0, 10);
  const staticUrls = [
    { loc: `${site}/`, pri: "1.0", freq: "daily" },
    { loc: `${site}/catalog`, pri: "0.9", freq: "daily" },
    { loc: `${site}/wholesale`, pri: "0.9", freq: "weekly" },
    { loc: `${site}/about`, pri: "0.8", freq: "monthly" },
    { loc: `${site}/blog`, pri: "0.8", freq: "weekly" },
    { loc: `${site}/contact`, pri: "0.8", freq: "monthly" },
    ...categories.map((cat) => ({ loc: `${site}/category/${cat.slug}`, pri: "0.9", freq: "weekly" })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticUrls
  .map(
    (u) =>
      `  <url><loc>${escXml(u.loc)}</loc><lastmod>${now}</lastmod><changefreq>${u.freq}</changefreq><priority>${u.pri}</priority></url>`
  )
  .join("\n")}
</urlset>`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=1800" },
  });
});

app.get("/sitemap-products.xml", async (c) => {
  const site = c.env.SITE_URL.replace(/\/$/, "");
  const { results } = await c.env.DB.prepare(
    `SELECT slug, title_th, image_url, image_alt, updated_at FROM products WHERE status = 'published' ORDER BY id ASC`
  ).all<ProductRow>();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${(results || [])
  .map(
    (p) => `  <url>
    <loc>${escXml(`${site}/products/${p.slug}`)}</loc>
    <lastmod>${escXml((p.updated_at || new Date().toISOString()).slice(0, 10))}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
    <image:image>
      <image:loc>${escXml(p.image_url)}</image:loc>
      <image:title>${escXml(p.title_th)}</image:title>
      <image:caption>${escXml(p.image_alt)}</image:caption>
    </image:image>
  </url>`
  )
  .join("\n")}
</urlset>`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=1800" },
  });
});

app.get("/sitemap-blog.xml", async (c) => {
  const site = c.env.SITE_URL.replace(/\/$/, "");
  const { results } = await c.env.DB.prepare(
    `SELECT slug, updated_at, published_at FROM articles WHERE status = 'published' ORDER BY published_at DESC`
  ).all<ArticleRow>();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${(results || [])
  .map(
    (a) =>
      `  <url><loc>${escXml(`${site}/blog/${a.slug}`)}</loc><lastmod>${escXml((a.updated_at || a.published_at).slice(0, 10))}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`
  )
  .join("\n")}
</urlset>`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=1800" },
  });
});

// 3. Public SSR Storefront Routes
app.get("/", async (c) => {
  const [categories, featuredRes, articlesRes, reviewsRes] = await Promise.all([
    getCategories(c.env),
    c.env.DB.prepare(
      `SELECT * FROM products WHERE status = 'published' ORDER BY featured DESC, id ASC LIMIT 8`
    ).all<ProductRow>(),
    c.env.DB.prepare(
      `SELECT * FROM articles WHERE status = 'published' ORDER BY published_at DESC LIMIT 4`
    ).all<ArticleRow>(),
    c.env.DB.prepare(`SELECT * FROM reviews WHERE active = 1 ORDER BY id ASC LIMIT 6`).all<ReviewRow>(),
  ]);

  return htmlResp(
    renderHomePage(c.env, {
      categories,
      featuredProducts: featuredRes.results || [],
      articles: articlesRes.results || [],
      reviews: reviewsRes.results || [],
    }),
    200,
    300
  );
});

app.get("/catalog", async (c) => {
  const q = (c.req.query("q") || "").trim().slice(0, 80);
  const categories = await getCategories(c.env);
  let products: ProductRow[] = [];

  if (q) {
    const like = `%${q}%`;
    const res = await c.env.DB.prepare(
      `SELECT * FROM products WHERE status = 'published'
       AND (title_th LIKE ? OR subtitle_th LIKE ? OR fit_type LIKE ? OR wash_color LIKE ? OR description_th LIKE ? OR sku LIKE ?)
       ORDER BY featured DESC, id ASC`
    )
      .bind(like, like, like, like, like, like)
      .all<ProductRow>();
    products = res.results || [];
  } else {
    const res = await c.env.DB.prepare(
      `SELECT * FROM products WHERE status = 'published' ORDER BY featured DESC, id ASC`
    ).all<ProductRow>();
    products = res.results || [];
  }

  return htmlResp(renderCatalogPage(c.env, { categories, products, query: q }), 200, q ? 0 : 300);
});

app.get("/category/:slug", async (c) => {
  const slug = c.req.param("slug");
  const categories = await getCategories(c.env);
  const activeCategory = categories.find((x) => x.slug === slug) || null;
  if (!activeCategory) {
    return htmlResp(renderNotFoundPage(c.env, categories, `/category/${slug}`), 404, 0);
  }
  const res = await c.env.DB.prepare(
    `SELECT * FROM products WHERE status = 'published' AND category_slug = ? ORDER BY featured DESC, id ASC`
  )
    .bind(slug)
    .all<ProductRow>();

  return htmlResp(
    renderCatalogPage(c.env, { categories, products: res.results || [], activeCategory }),
    200,
    300
  );
});

app.get("/products/:slug", async (c) => {
  const slug = c.req.param("slug");
  const [categories, product] = await Promise.all([
    getCategories(c.env),
    c.env.DB.prepare(`SELECT * FROM products WHERE slug = ? AND status = 'published' LIMIT 1`)
      .bind(slug)
      .first<ProductRow>(),
  ]);

  if (!product) {
    return htmlResp(renderNotFoundPage(c.env, categories, `/products/${slug}`), 404, 0);
  }

  const category = categories.find((x) => x.slug === product.category_slug) || null;
  const relRes = await c.env.DB.prepare(
    `SELECT * FROM products WHERE status = 'published' AND slug != ?
     ORDER BY CASE WHEN category_slug = ? THEN 0 ELSE 1 END, featured DESC, id ASC LIMIT 4`
  )
    .bind(slug, product.category_slug)
    .all<ProductRow>();

  return htmlResp(
    renderProductDetailPage(c.env, {
      categories,
      product,
      category,
      related: relRes.results || [],
    }),
    200,
    300
  );
});

app.get("/wholesale", async (c) => {
  const categories = await getCategories(c.env);
  return htmlResp(renderWholesalePage(c.env, categories), 200, 600);
});

app.get("/about", async (c) => {
  const [categories, reviewsRes] = await Promise.all([
    getCategories(c.env),
    c.env.DB.prepare(`SELECT * FROM reviews WHERE active = 1 ORDER BY id ASC`).all<ReviewRow>(),
  ]);
  return htmlResp(renderAboutPage(c.env, categories, reviewsRes.results || []), 200, 600);
});

app.get("/blog", async (c) => {
  const [categories, articlesRes] = await Promise.all([
    getCategories(c.env),
    c.env.DB.prepare(
      `SELECT * FROM articles WHERE status = 'published' ORDER BY published_at DESC`
    ).all<ArticleRow>(),
  ]);
  return htmlResp(renderBlogIndexPage(c.env, categories, articlesRes.results || []), 200, 300);
});

app.get("/blog/:slug", async (c) => {
  const slug = c.req.param("slug");
  const [categories, article] = await Promise.all([
    getCategories(c.env),
    c.env.DB.prepare(`SELECT * FROM articles WHERE slug = ? AND status = 'published' LIMIT 1`)
      .bind(slug)
      .first<ArticleRow>(),
  ]);
  if (!article) {
    return htmlResp(renderNotFoundPage(c.env, categories, `/blog/${slug}`), 404, 0);
  }
  const recentRes = await c.env.DB.prepare(
    `SELECT * FROM articles WHERE status = 'published' AND slug != ? ORDER BY published_at DESC LIMIT 4`
  )
    .bind(slug)
    .all<ArticleRow>();
  return htmlResp(
    renderArticleDetailPage(c.env, categories, article, recentRes.results || []),
    200,
    600
  );
});

app.get("/contact", async (c) => {
  const categories = await getCategories(c.env);
  return htmlResp(renderContactPage(c.env, categories), 200, 300);
});

// 4. Privacy-First Wholesale Quote Inquiry API (Turnstile + Honeypot + KV Rate Limit + D1 + Cloudflare Email)
app.post("/api/inquiry", async (c) => {
  const clientIp = c.req.header("cf-connecting-ip") || "";
  const ipCountry = c.req.header("cf-ipcountry") || "TH";

  // Simple KV IP rate limit: max 6 submissions per IP per 15 minutes
  if (clientIp) {
    const rlKey = `rl:inq:${clientIp}`;
    const cur = Number((await c.env.SEO_CACHE.get(rlKey)) || "0");
    if (cur >= 6) {
      return c.json(
        { ok: false, error: "คุณส่งคำขอถี่เกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้งครับ" },
        429
      );
    }
    await c.env.SEO_CACHE.put(rlKey, String(cur + 1), { expirationTtl: 900 });
  }

  let body: Record<string, string> = {};
  const ct = c.req.header("content-type") || "";
  if (ct.includes("application/json")) {
    body = (await c.req.json().catch(() => ({}))) as Record<string, string>;
  } else {
    const fd = await c.req.parseBody();
    for (const [k, v] of Object.entries(fd)) {
      if (typeof v === "string") body[k] = v;
    }
  }

  // Honeypot silent drop for bots
  if (body.website_hp && body.website_hp.trim().length > 0) {
    return c.json({ ok: true, refCode: "JP-OK" });
  }

  const customerName = (body.customer_name || "").trim().slice(0, 120);
  const contactChannel = (body.contact_channel || "LINE ID").trim().slice(0, 40);
  const contactValue = (body.contact_value || "").trim().slice(0, 140);
  const customerEmail = (body.customer_email || "").trim().slice(0, 140);
  const businessType = (body.business_type || "ร้านค้าออนไลน์").trim().slice(0, 100);
  const quantityTier = (body.quantity_tier || "10–29 ตัว").trim().slice(0, 100);
  const message = (body.message || "").trim().slice(0, 1500);
  const sourcePage = (body.source_page || "/contact").trim().slice(0, 120);
  const turnstileToken = body["cf-turnstile-response"] || "";

  if (!customerName || !contactValue) {
    return c.json(
      { ok: false, error: "กรุณากรอกชื่อผู้ติดต่อและช่องทางให้ทีมงานติดต่อกลับให้ครบถ้วนครับ" },
      400
    );
  }

  // Verify Turnstile token server-side
  const tsCheck = await verifyTurnstile(c.env, turnstileToken, "wholesale_quote", clientIp);
  if (!tsCheck.ok) {
    return c.json({ ok: false, error: tsCheck.reason || "Anti-spam verification failed" }, 403);
  }

  let selectedItems: Array<{ sku: string; title: string; qty?: number }> = [];
  try {
    const parsed = JSON.parse(body.selected_items || "[]");
    if (Array.isArray(parsed)) {
      selectedItems = parsed
        .slice(0, 30)
        .map((x) => {
          const qty = Number(x.qty);
          return {
            sku: String(x.sku || "").slice(0, 32),
            title: String(x.title || "").slice(0, 120),
            ...(Number.isFinite(qty) && qty > 0 ? { qty: Math.min(500, Math.round(qty)) } : {}),
          };
        })
        .filter((x) => x.sku || x.title);
    }
  } catch {}

  const refCode = `JP${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;

  // Persist to D1 first (never lose a lead)
  await c.env.DB.prepare(
    `INSERT INTO inquiries (ref_code, customer_name, contact_channel, contact_value, customer_email, business_type, quantity_tier, selected_items_json, message, source_page, ip_country, email_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'sending')`
  )
    .bind(
      refCode,
      customerName,
      contactChannel,
      contactValue,
      customerEmail,
      businessType,
      quantityTier,
      JSON.stringify(selectedItems),
      message,
      sourcePage,
      ipCountry
    )
    .run();

  // Send real-time email notification via Cloudflare Email Service -> k.wonglomnil@hotmail.com
  const mailRes = await sendLeadEmail(c.env, {
    refCode,
    customerName,
    contactChannel,
    contactValue,
    customerEmail,
    businessType,
    quantityTier,
    selectedItems,
    message,
    sourcePage,
    ipCountry,
  });

  await c.env.DB.prepare(
    `UPDATE inquiries SET email_status = ?, email_error = ? WHERE ref_code = ?`
  )
    .bind(mailRes.sent ? "sent" : "stored_only", mailRes.error || "", refCode)
    .run();

  return c.json({ ok: true, refCode, emailSent: mailRes.sent });
});

// 5. Admin Console & Auto-Source APIs (Protected by ADMIN_TOKEN secret)
app.get("/admin", async (c) => {
  const authed = await isAdminAuthorized(c.req.raw, c.env);
  if (!authed) {
    return htmlResp(renderAdminPage(c.env, false), 200, 0);
  }
  const [leads, feeds, logs, redirects, hits, pCnt, aCnt, lCnt, rCnt, lastFeedRaw, lastArtRaw] =
    await Promise.all([
      c.env.DB.prepare(`SELECT * FROM inquiries ORDER BY id DESC LIMIT 30`).all<InquiryRow>(),
      c.env.DB.prepare(`SELECT * FROM feed_sources ORDER BY id DESC`).all<FeedSourceRow>(),
      c.env.DB.prepare(`SELECT * FROM ingestion_logs ORDER BY id DESC LIMIT 30`).all<IngestionLogRow>(),
      c.env.DB.prepare(`SELECT * FROM legacy_redirects ORDER BY hit_count DESC, id ASC`).all<LegacyRedirectRow>(),
      c.env.DB.prepare(
        `SELECT path, hit_count, referer, last_seen_at FROM legacy_hits WHERE resolved = 0 ORDER BY hit_count DESC LIMIT 30`
      ).all<{ path: string; hit_count: number; referer: string; last_seen_at: string }>(),
      c.env.DB.prepare(`SELECT COUNT(*) AS n FROM products WHERE status = 'published'`).first<{ n: number }>(),
      c.env.DB.prepare(`SELECT COUNT(*) AS n FROM articles WHERE status = 'published'`).first<{ n: number }>(),
      c.env.DB.prepare(`SELECT COUNT(*) AS n FROM inquiries`).first<{ n: number }>(),
      c.env.DB.prepare(`SELECT COUNT(*) AS n FROM ingestion_logs WHERE action_taken = 'rejected_text_overlay'`).first<{ n: number }>(),
      c.env.SEO_CACHE.get("cron:last_feed_sync"),
      c.env.SEO_CACHE.get("cron:last_article_gen"),
    ]);

  const parseJsonSafe = (raw: string | null): Record<string, unknown> | null => {
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return null;
    }
  };

  return htmlResp(
    renderAdminPage(c.env, true, {
      leads: leads.results || [],
      feeds: feeds.results || [],
      logs: logs.results || [],
      redirects: redirects.results || [],
      hits: hits.results || [],
      counts: {
        products: pCnt?.n || 0,
        articles: aCnt?.n || 0,
        leads: lCnt?.n || 0,
        rejectedText: rCnt?.n || 0,
      },
      cronStatus: {
        lastFeedSync: parseJsonSafe(lastFeedRaw),
        lastArticleGen: parseJsonSafe(lastArtRaw),
      },
    }),
    200,
    0
  );
});

app.post("/admin/login", async (c) => {
  const fd = await c.req.parseBody();
  const token = typeof fd.token === "string" ? fd.token.trim() : "";
  if (c.env.ADMIN_TOKEN && (await timingSafeEqual(token, c.env.ADMIN_TOKEN))) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: "/admin",
        "Set-Cookie": `jp_admin=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=86400`,
      },
    });
  }
  return c.text("Unauthorized", 401);
});

app.post("/admin/logout", () => {
  return new Response(null, {
    status: 302,
    headers: {
      Location: "/admin",
      "Set-Cookie": "jp_admin=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0",
    },
  });
});

app.use("/api/admin/*", async (c, next) => {
  if (!(await isAdminAuthorized(c.req.raw, c.env))) {
    return c.json({ ok: false, error: "Unauthorized" }, 401);
  }
  await next();
});

// Authenticated R2 Media Upload Endpoint (used for fast asset publishing & admin uploads)
app.put("/api/admin/media/*", async (c) => {
  const key = c.req.path.replace(/^\/api\/admin\/media\//, "").replace(/^\/+/, "");
  if (!key || key.includes("..")) return c.json({ ok: false, error: "Invalid key" }, 400);
  const ct = c.req.header("content-type") || "application/octet-stream";
  const body = await c.req.arrayBuffer();
  await c.env.MEDIA_BUCKET.put(key, body, {
    httpMetadata: {
      contentType: ct,
      cacheControl: "public, max-age=31536000, immutable",
    },
  });
  return c.json({ ok: true, key, bytes: body.byteLength, url: `${c.env.CDN_URL}/${key}` });
});

app.post("/api/admin/feeds", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Record<string, string>;
  if (!body.name || !body.feed_url) return c.json({ ok: false, error: "name and feed_url required" }, 400);
  const normalizedUrl = normalizeFeedUrl(body.feed_url);
  await c.env.DB.prepare(
    `INSERT OR REPLACE INTO feed_sources (name, platform, feed_url, default_category, enabled, last_status)
     VALUES (?, ?, ?, ?, 1, 'ready')`
  )
    .bind(body.name, body.platform || "shopee", normalizedUrl, body.default_category || "womens-jeans")
    .run();
  return c.json({ ok: true, feed_url: normalizedUrl, message: "บันทึกฟีดเรียบร้อย พร้อมดึงอัตโนมัติทุก 6 ชั่วโมง" });
});

app.patch("/api/admin/feeds/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isFinite(id)) return c.json({ ok: false, error: "Invalid feed id" }, 400);
  const body = (await c.req.json().catch(() => ({}))) as { enabled?: number; feed_url?: string };
  if (typeof body.enabled === "number") {
    await c.env.DB.prepare(`UPDATE feed_sources SET enabled = ?, last_status = ? WHERE id = ?`)
      .bind(body.enabled ? 1 : 0, body.enabled ? "ready" : "paused", id)
      .run();
  }
  if (typeof body.feed_url === "string" && body.feed_url.startsWith("http")) {
    await c.env.DB.prepare(`UPDATE feed_sources SET feed_url = ? WHERE id = ?`)
      .bind(body.feed_url.trim(), id)
      .run();
  }
  return c.json({ ok: true, id, enabled: body.enabled });
});

app.delete("/api/admin/feeds/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isFinite(id)) return c.json({ ok: false, error: "Invalid feed id" }, 400);
  await c.env.DB.prepare(`DELETE FROM feed_sources WHERE id = ?`).bind(id).run();
  return c.json({ ok: true, deletedId: id });
});

app.post("/api/admin/sync-feeds", async (c) => {
  const result = await syncAllEnabledFeeds(c.env);
  return c.json({ ok: true, ...result });
});

app.post("/api/admin/ingest-item", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Record<string, string>;
  if (!body.title || !body.image_url) {
    return c.json({ ok: false, error: "title and image_url are required" }, 400);
  }
  const result = await ingestCandidateItem(c.env, {
    title: body.title,
    image_url: body.image_url,
    source_url: body.source_url || "",
    platform: body.platform || "shopee",
    default_category: body.default_category || "womens-jeans",
  });
  return c.json(result);
});

app.post("/api/admin/import-bulk", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Record<string, string>;
  if (!body.payload || !body.payload.trim()) {
    return c.json({ ok: false, error: "payload (CSV/JSON/XML) is required" }, 400);
  }
  const result = await ingestBulkPayload(
    c.env,
    body.payload,
    body.platform || "shopee",
    body.default_category || "womens-jeans"
  );
  return c.json(result);
});

app.post("/api/admin/generate-article", async (c) => {
  const result = await generateNextSeoArticle(c.env);
  return c.json(result);
});

app.post("/api/admin/test-email", async (c) => {
  const res = await sendLeadEmail(c.env, {
    refCode: "JP-TEST-LIVE",
    customerName: "ทดสอบระบบแจ้งเตือน JeansProp",
    contactChannel: "ระบบอัตโนมัติ",
    contactValue: "https://jeansprop.com/admin",
    customerEmail: "",
    businessType: "ทดสอบระบบ Cloudflare Email Routing",
    quantityTier: "30–49 ตัว (ทดสอบ)",
    selectedItems: [{ sku: "JP-W001", title: "กางเกงยีนส์แฟชั่นผู้หญิง สีขาวออฟไวท์", qty: 20 }],
    message: "หากคุณได้รับอีเมลนี้ แปลว่าระบบรับคำขอราคาส่งจาก jeansprop.com ยิงตรงเข้า k.wonglomnil@hotmail.com พร้อมใช้งาน 100% ครับ",
    sourcePage: "/admin",
    ipCountry: "TH",
  });
  return c.json({ ok: res.sent, ...res });
});

app.post("/api/admin/ping-indexnow", async (c) => {
  const site = c.env.SITE_URL.replace(/\/$/, "");
  const [cats, prods, arts] = await Promise.all([
    getCategories(c.env),
    c.env.DB.prepare(`SELECT slug FROM products WHERE status = 'published'`).all<{ slug: string }>(),
    c.env.DB.prepare(`SELECT slug FROM articles WHERE status = 'published'`).all<{ slug: string }>(),
  ]);
  const urls = [
    `${site}/`,
    `${site}/catalog`,
    `${site}/wholesale`,
    `${site}/about`,
    `${site}/blog`,
    `${site}/contact`,
    ...cats.map((x) => `${site}/category/${x.slug}`),
    ...(prods.results || []).map((x) => `${site}/products/${x.slug}`),
    ...(arts.results || []).map((x) => `${site}/blog/${x.slug}`),
  ];
  await pingIndexNow(c.env, urls);
  return c.json({ ok: true, submittedCount: urls.length });
});

// Live Sample Shopee/Lazada Feed JSON Endpoints (demonstrates auto-sync schema & allows 1-click testing)
app.get("/api/feed-sample/shopee-denim.json", (c) => {
  return c.json(getSampleFeedPayload("shopee", c.env.CDN_URL), 200, {
    "Cache-Control": "public, max-age=300",
  });
});

app.get("/api/feed-sample/lazada-denim.json", (c) => {
  return c.json(getSampleFeedPayload("lazada", c.env.CDN_URL), 200, {
    "Cache-Control": "public, max-age=300",
  });
});

app.get("/api/health", async (c) => {
  const [counts, lastFeedRaw, lastArtRaw] = await Promise.all([
    c.env.DB.prepare(
      `SELECT
        (SELECT COUNT(*) FROM products WHERE status='published') AS products,
        (SELECT COUNT(*) FROM categories WHERE active=1) AS categories,
        (SELECT COUNT(*) FROM articles WHERE status='published') AS articles,
        (SELECT COUNT(*) FROM legacy_redirects) AS redirects,
        (SELECT COUNT(*) FROM feed_sources WHERE enabled=1) AS enabled_feeds,
        (SELECT COUNT(*) FROM feed_sources) AS total_feeds`
    ).first(),
    c.env.SEO_CACHE.get("cron:last_feed_sync"),
    c.env.SEO_CACHE.get("cron:last_article_gen"),
  ]);
  const safeParse = (s: string | null) => {
    if (!s) return null;
    try {
      return JSON.parse(s);
    } catch {
      return null;
    }
  };
  return c.json({
    ok: true,
    service: "jeansprop",
    timestamp: new Date().toISOString(),
    counts,
    autopilot: {
      crons: ["0 */6 * * *", "0 2 * * 2,5"],
      lastFeedSync: safeParse(lastFeedRaw),
      lastArticleGen: safeParse(lastArtRaw),
    },
  });
});

// 6. 404 Handler + Automatic Edge Legacy-Link Radar
app.notFound(async (c) => {
  const url = new URL(c.req.url);
  // Ignore bot vulnerability scanners and dotfiles; record genuine legacy paths only
  const isScannerNoise =
    url.pathname.includes("/.") ||
    url.pathname.startsWith("/wp-") ||
    url.pathname === "/favicon.ico" ||
    /\.(php|env|git|asp|aspx|jsp|cgi|sql|zip|tar|gz|bak|yml|yaml|db|ini|cfg|log|conf)$/i.test(
      url.pathname
    );
  if (!isScannerNoise) {
    c.executionCtx.waitUntil(
      c.env.DB.prepare(
        `INSERT INTO legacy_hits (path, query_sample, referer, user_agent, hit_count)
         VALUES (?, ?, ?, ?, 1)
         ON CONFLICT(path) DO UPDATE SET hit_count = hit_count + 1, last_seen_at = datetime('now'), referer = COALESCE(NULLIF(excluded.referer, ''), legacy_hits.referer)`
      )
        .bind(
          url.pathname.slice(0, 250),
          url.search.slice(0, 120),
          (c.req.header("referer") || "").slice(0, 250),
          (c.req.header("user-agent") || "").slice(0, 200)
        )
        .run()
    );
  }
  const categories = await getCategories(c.env);
  return htmlResp(renderNotFoundPage(c.env, categories, url.pathname), 404, 0);
});

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return app.fetch(request, env, ctx);
  },

  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    console.log(JSON.stringify({ event: "cron_start", cron: controller.cron }));
    if (controller.cron === "0 2 * * 2,5") {
      ctx.waitUntil(
        generateNextSeoArticle(env).then((r) =>
          console.log(JSON.stringify({ event: "cron_seo_article", result: r }))
        )
      );
    } else {
      ctx.waitUntil(
        syncAllEnabledFeeds(env).then((r) =>
          console.log(JSON.stringify({ event: "cron_feed_sync", result: r }))
        )
      );
    }
  },
} satisfies ExportedHandler<Env>;
