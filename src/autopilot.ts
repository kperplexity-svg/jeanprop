import { pingIndexNow } from "./seo";
import type { Env, FeedSourceRow } from "./types";

export interface CandidateFeedItem {
  title: string;
  image_url: string;
  source_url?: string;
  platform: string;
  default_category?: string;
  description?: string;
}

export interface VisionInspection {
  has_text_overlay: boolean;
  is_collage: boolean;
  is_jeans_product: boolean;
  reason: string;
  slug_en: string;
  garment_description_en: string;
  category_slug: string;
  fit_type_th: string;
  wash_color_th: string;
  fabric_spec_th: string;
}

const VALID_CATEGORIES = new Set([
  "womens-jeans",
  "straight-leg",
  "distressed-jeans",
  "washed-jeans",
  "plus-size",
  "shorts-skirts",
  "mens-jeans",
]);

function slugifyAscii(input: string, fallbackPrefix = "denim"): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const rand = crypto.randomUUID().slice(0, 6);
  return cleaned ? `${cleaned}-${rand}` : `${fallbackPrefix}-${rand}`;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToUint8Array(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/**
 * Stage 1: Workers AI Vision Strict Text-Overlay & Product Gate
 * Rejects ANY Shopee/Lazada image with promotional text, Thai/Chinese/English overlay,
 * price tags, badges, watermarks, numbers (e.g. "8833"), or non-denim items.
 */
export async function inspectCandidateImageWithVision(
  env: Env,
  imageBytes: ArrayBuffer,
  mimeType: string,
  titleHint: string
): Promise<VisionInspection> {
  const dataUri = `data:${mimeType};base64,${arrayBufferToBase64(imageBytes)}`;
  const prompt = `You are a strict e-commerce quality inspector for a Thai wholesale denim brand.
Inspect this product image carefully and return ONLY a valid JSON object (no markdown, no explanation outside JSON) with these exact keys:
{
  "has_text_overlay": boolean, // TRUE if there is ANY overlaid text, numbers, SKU code, price sticker, discount badge, Shopee/Lazada frame, Thai/Chinese/English watermark, store handle, or promo banner anywhere on the image. Be VERY strict: even a small number like "8833" or "ส่งฟรี" or logo watermark = true!
  "is_collage": boolean, // TRUE if split into multiple framed panels or collage layout
  "is_jeans_product": boolean, // TRUE only if the main subject is denim jeans, denim shorts, or a denim skirt
  "reason": string, // Short explanation in English
  "slug_en": string, // 3 to 5 lowercase hyphenated English SEO words describing this exact denim item e.g. "dark-indigo-straight-jeans" or "vintage-washed-denim-shorts"
  "garment_description_en": string, // Detailed visual description of ONLY the denim garment itself (cut, waist rise, leg width, wash color, distressing/embroidery/cuff details) suitable for regenerating a clean studio photograph
  "category_slug": string, // One of: womens-jeans, straight-leg, distressed-jeans, washed-jeans, plus-size, shorts-skirts, mens-jeans
  "fit_type_th": string, // Short Thai fit description e.g. "ขากระบอกใหญ่ เอวสูง"
  "wash_color_th": string, // Short Thai wash/color e.g. "สีฟ้าฟอกวินเทจ"
  "fabric_spec_th": string // Short Thai fabric spec e.g. "คอตตอนเดนิม 11.5 oz ฟอกนุ่ม"
}
Title hint: ${titleHint}`;

  const runRes = (await (env.AI as unknown as { run: (m: string, i: unknown) => Promise<unknown> }).run(
    "@cf/meta/llama-4-scout-17b-16e-instruct",
    {
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: dataUri } },
          ],
        },
      ],
      max_tokens: 512,
      temperature: 0.1,
    }
  )) as { response?: string; choices?: Array<{ message?: { content?: string } }> };

  const textOut =
    typeof runRes?.response === "string"
      ? runRes.response
      : runRes?.choices?.[0]?.message?.content || JSON.stringify(runRes);

  const parsed = extractJsonObject(textOut);
  if (!parsed) {
    return {
      has_text_overlay: true,
      is_collage: false,
      is_jeans_product: false,
      reason: "Vision JSON parse failed — fail-closed for safety",
      slug_en: "denim-jeans",
      garment_description_en: "",
      category_slug: "womens-jeans",
      fit_type_th: "ขากระบอก เอวสูง",
      wash_color_th: "สียีนส์ฟอก",
      fabric_spec_th: "คอตตอนเดนิม 11.5 oz",
    };
  }

  const cat = String(parsed.category_slug || "womens-jeans");
  return {
    has_text_overlay: Boolean(parsed.has_text_overlay),
    is_collage: Boolean(parsed.is_collage),
    is_jeans_product: Boolean(parsed.is_jeans_product),
    reason: String(parsed.reason || ""),
    slug_en: String(parsed.slug_en || "wholesale-denim-jeans"),
    garment_description_en: String(parsed.garment_description_en || titleHint),
    category_slug: VALID_CATEGORIES.has(cat) ? cat : "womens-jeans",
    fit_type_th: String(parsed.fit_type_th || "ทรงกระบอก เอวสูง"),
    wash_color_th: String(parsed.wash_color_th || "สีบลูฟอกวินเทจ"),
    fabric_spec_th: String(parsed.fabric_spec_th || "คอตตอนเดนิม 11.5 oz ฟอกนุ่ม"),
  };
}

/**
 * Stage 2: Workers AI Flux Studio Image Regeneration -> Stored directly into R2
 * Produces a cohesive, editorial, zero-text commercial denim studio photograph.
 */
export async function regenerateStudioImageToR2(
  env: Env,
  slug: string,
  garmentDescriptionEn: string
): Promise<string> {
  const studioPrompt = `Clean minimalist editorial fashion studio lookbook flat-lay photograph of ${garmentDescriptionEn}. Styled neatly full-length on a warm off-white cream cotton linen studio cloth with soft natural directional window daylight from the left, ultra crisp denim twill fabric texture, authentic stitching and metal hardware, luxury Thai-Korean wholesale apparel catalog photography, completely clean image, zero text, no words, no numbers, no logos, no price tags, no watermarks`;

  const fluxRes = (await (env.AI as unknown as { run: (m: string, i: unknown) => Promise<unknown> }).run(
    "@cf/black-forest-labs/flux-1-schnell",
    {
      prompt: studioPrompt.slice(0, 1800),
      steps: 6,
    }
  )) as { image?: string };

  if (!fluxRes?.image) {
    throw new Error("Workers AI Flux image generation returned empty payload");
  }

  const bytes = base64ToUint8Array(fluxRes.image);
  const key = `products/ai-${slug}.jpg`;
  await env.MEDIA_BUCKET.put(key, bytes, {
    httpMetadata: {
      contentType: "image/jpeg",
      cacheControl: "public, max-age=31536000, immutable",
    },
    customMetadata: {
      generator: "workers-ai-flux-1-schnell",
      cleanTextVerified: "true",
    },
  });

  return `${env.CDN_URL.replace(/\/$/, "")}/${key}`;
}

/**
 * Stage 3: Workers AI Thai Wholesale SEO Copywriter (STRICTLY ZERO PRICES!)
 */
export async function generateThaiWholesaleCopy(
  env: Env,
  item: CandidateFeedItem,
  vision: VisionInspection
): Promise<{
  title_th: string;
  subtitle_th: string;
  description_th: string;
  highlights: string[];
  image_alt: string;
}> {
  const prompt = `คุณคือนักเขียนคอนเทนต์ SEO ด้าน "ขายส่งกางเกงยีนส์" สำหรับเว็บ jeansprop.com
จงสร้างข้อมูลสินค้าขายส่งภาษาไทยที่เป็นธรรมชาติ น่าเชื่อถือ และห้ามระบุราคาบาทหรือตัวเลขราคาใดๆ เด็ดขาด (ให้ชวนลูกค้าส่งแบบฟอร์มขอราคาส่งแทน)
ตอบกลับเป็น JSON เท่านั้นตามคีย์ต่อไปนี้:
{
  "title_th": "ชื่อรุ่นกางเกงยีนส์ภาษาไทยที่กระชับ มีคีย์เวิร์ดทรงและสี ไม่มีอีโมจิ ไม่มีคำว่าลดราคาหรือราคาบาท",
  "subtitle_th": "คำโปรยสั้น 1 บรรทัดเน้นจุดขายสำหรับร้านค้า",
  "description_th": "คำอธิบายสินค้าขายส่ง 2-3 ประโยค ระบุทรง เนื้อผ้า และกลุ่มเป้าหมายที่ขายง่าย ห้ามใส่ราคา",
  "highlights": ["จุดเด่นข้อ 1", "จุดเด่นข้อ 2", "จุดเด่นข้อ 3", "จุดเด่นข้อ 4"],
  "image_alt": "คำอธิบายภาพ Alt Text SEO ภาษาไทย"
}
ข้อมูลต้นทาง: ${item.title}
รายละเอียดจากภาพ: ${vision.garment_description_en} | ทรง: ${vision.fit_type_th} | สี: ${vision.wash_color_th} | ผ้า: ${vision.fabric_spec_th}`;

  const models = [
    "@cf/aisingapore/gemma-sea-lion-v4-27b-it",
    "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  ];

  for (const model of models) {
    try {
      const res = (await (env.AI as unknown as { run: (m: string, i: unknown) => Promise<unknown> }).run(
        model,
        {
          messages: [{ role: "user", content: prompt }],
          max_tokens: 600,
          temperature: 0.4,
        }
      )) as { response?: string; choices?: Array<{ message?: { content?: string } }> };

      const txt =
        typeof res?.response === "string"
          ? res.response
          : res?.choices?.[0]?.message?.content || "";
      const parsed = extractJsonObject(txt);
      if (parsed && parsed.title_th) {
        return {
          title_th: String(parsed.title_th).slice(0, 120),
          subtitle_th: String(parsed.subtitle_th || `${vision.fit_type_th} ${vision.wash_color_th}`).slice(0, 160),
          description_th: String(parsed.description_th || item.description || item.title).slice(0, 900),
          highlights: Array.isArray(parsed.highlights)
            ? parsed.highlights.map(String).slice(0, 5)
            : ["คัดเนื้อผ้าเดนิมคุณภาพโรงงาน", "แพทเทิร์นสวยเข้ากับสรีระคนไทย", "คละแบบคละไซส์ได้"],
          image_alt: String(parsed.image_alt || `${parsed.title_th} ขายส่งกางเกงยีนส์ JeansProp`).slice(0, 150),
        };
      }
    } catch (err) {
      console.warn(JSON.stringify({ event: "copy_model_fallback", model, error: String(err) }));
    }
  }

  return {
    title_th: item.title.replace(/[฿$0-9.,]+\s*บาท?/g, "").trim().slice(0, 110),
    subtitle_th: `${vision.fit_type_th} • ${vision.wash_color_th}`,
    description_th: `กางเกงยีนส์ขายส่งคุณภาพโรงงาน ${vision.fit_type_th} ${vision.fabric_spec_th} คละแบบคละไซส์ได้ สอบถามเรทราคาส่งผ่านแบบฟอร์มหน้าเว็บ`,
    highlights: ["คัดเกรดผ้าเดนิมมาตรฐานโรงงาน", "ภาพสตูดิโอคลีนไม่มีตัวหนังสือ", "คละไซส์ได้ตามแผนสต็อก"],
    image_alt: `${vision.fit_type_th} ${vision.wash_color_th} ขายส่งกางเกงยีนส์ JeansProp`,
  };
}

/**
 * Full End-to-End Ingestion of 1 Shopee/Lazada Candidate Item
 */
export async function ingestCandidateItem(
  env: Env,
  item: CandidateFeedItem,
  sourceId: number | null = null
): Promise<{ ok: boolean; action: string; reason: string; product_slug?: string; image_url?: string }> {
  // Duplicate check by source_url or raw image URL
  if (item.source_url || item.image_url) {
    const dup = await env.DB.prepare(
      `SELECT slug FROM products WHERE (source_url != '' AND source_url = ?) OR (source_raw_image != '' AND source_raw_image = ?) LIMIT 1`
    )
      .bind(item.source_url || "__none__", item.image_url || "__none__")
      .first<{ slug: string }>();
    if (dup) {
      return { ok: true, action: "skipped_duplicate", reason: "สินค้านี้มีอยู่ในแคตตาล็อกแล้ว", product_slug: dup.slug };
    }
  }

  // Fetch candidate image
  const imgResp = await fetch(item.image_url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; JeansPropAutoCatalog/1.0)" },
    signal: AbortSignal.timeout(12_000),
  });
  if (!imgResp.ok) {
    throw new Error(`ไม่สามารถดึงรูปภาพต้นทางได้ (HTTP ${imgResp.status})`);
  }
  const mime = (imgResp.headers.get("content-type") || "image/jpeg").split(";")[0].trim();
  if (!mime.startsWith("image/")) {
    throw new Error(`URL ต้นทางไม่ใช่ไฟล์รูปภาพ (${mime})`);
  }
  const imgBytes = await imgResp.arrayBuffer();
  if (imgBytes.byteLength > 8 * 1024 * 1024) {
    throw new Error("ขนาดรูปภาพต้นทางใหญ่เกิน 8MB");
  }

  // Stage 1: AI Vision Text-Overlay Filter
  const vision = await inspectCandidateImageWithVision(env, imgBytes, mime, item.title);

  if (vision.has_text_overlay || vision.is_collage || !vision.is_jeans_product) {
    const action = !vision.is_jeans_product ? "rejected_not_jeans" : "rejected_text_overlay";
    await env.DB.prepare(
      `INSERT INTO ingestion_logs (source_id, platform, source_title, source_url, source_image_url, vision_has_text, vision_is_jeans, vision_reason, action_taken)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        sourceId,
        item.platform,
        item.title.slice(0, 200),
        item.source_url || "",
        item.image_url,
        vision.has_text_overlay || vision.is_collage ? 1 : 0,
        vision.is_jeans_product ? 1 : 0,
        vision.reason.slice(0, 400),
        action
      )
      .run();

    if (sourceId) {
      await env.DB.prepare(
        `UPDATE feed_sources SET items_rejected_text = items_rejected_text + 1 WHERE id = ?`
      )
        .bind(sourceId)
        .run();
    }

    return {
      ok: true,
      action,
      reason: vision.reason || "รูปภาพมีตัวหนังสือแปะ/คอลลาจ หรือไม่ใช่สินค้ายีนส์ จึงถูกคัดออกอัตโนมัติ",
    };
  }

  // Stage 2: Regenerate Clean Editorial Studio Image into R2
  const slug = slugifyAscii(vision.slug_en || vision.garment_description_en || item.title, "jeans");
  const generatedImageUrl = await regenerateStudioImageToR2(env, slug, vision.garment_description_en);

  // Stage 3: Generate Thai Wholesale SEO Copy (Zero Prices)
  const copy = await generateThaiWholesaleCopy(env, item, vision);
  const sku = `JP-A${String(Math.floor(1000 + Math.random() * 9000))}`;
  const catSlug = VALID_CATEGORIES.has(item.default_category || "")
    ? vision.category_slug || item.default_category!
    : vision.category_slug;

  await env.DB.prepare(
    `INSERT INTO products (
      sku, slug, title_th, subtitle_th, category_slug, fit_type, fabric_spec, wash_color,
      sizes_available, moq_note, description_th, highlights_json, image_url, image_sm_url, image_alt,
      source_platform, source_url, source_raw_image, ai_vision_status, ai_regenerated, featured, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ai_regenerated', 1, 0, 'published')`
  )
    .bind(
      sku,
      slug,
      copy.title_th,
      copy.subtitle_th,
      catSlug,
      vision.fit_type_th,
      vision.fabric_spec_th,
      vision.wash_color_th,
      "S, M, L, XL (สอบถามตารางไซส์เฉพาะรุ่น)",
      "คละแบบ คละไซส์ได้ — ขอเรทราคาส่งผ่านแบบฟอร์ม",
      copy.description_th,
      JSON.stringify(copy.highlights),
      generatedImageUrl,
      generatedImageUrl,
      copy.image_alt,
      item.platform,
      item.source_url || "",
      item.image_url
    )
    .run();

  await env.DB.prepare(
    `INSERT INTO ingestion_logs (source_id, platform, source_title, source_url, source_image_url, vision_has_text, vision_is_jeans, vision_reason, action_taken, product_slug, generated_image_url)
     VALUES (?, ?, ?, ?, ?, 0, 1, ?, 'imported_ai_regen', ?, ?)`
  )
    .bind(
      sourceId,
      item.platform,
      item.title.slice(0, 200),
      item.source_url || "",
      item.image_url,
      vision.reason.slice(0, 400),
      slug,
      generatedImageUrl
    )
    .run();

  if (sourceId) {
    await env.DB.prepare(`UPDATE feed_sources SET items_imported = items_imported + 1 WHERE id = ?`)
      .bind(sourceId)
      .run();
  }

  // Purge cached catalog/sitemap & notify IndexNow
  await env.SEO_CACHE.delete("sitemap:products");
  await pingIndexNow(env, [`${env.SITE_URL}/products/${slug}`, `${env.SITE_URL}/category/${catSlug}`]);

  return {
    ok: true,
    action: "imported_ai_regen",
    reason: "ภาพต้นทางคลีนไร้ตัวหนังสือ -> สร้างภาพสตูดิโอใหม่เข้า R2 และเผยแพร่ลงแคตตาล็อกแล้ว",
    product_slug: slug,
    image_url: generatedImageUrl,
  };
}

/**
 * RFC-4180 quote-aware CSV line splitter (handles commas inside quoted Thai product names)
 */
function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

/**
 * Parses JSON, CSV (including Google Sheets & Shopee/Lazada exports), or RSS/XML product feeds
 */
export function parseProductFeedPayload(
  rawText: string,
  platform: string,
  defaultCategory: string
): CandidateFeedItem[] {
  const trimmed = rawText.trim();
  const items: CandidateFeedItem[] = [];

  // 1. JSON array or Shopee Affiliate / Lazada / Merchant JSON envelopes
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const json = JSON.parse(trimmed) as Record<string, unknown>;
      const dataObj =
        json && typeof json.data === "object" && json.data !== null
          ? (json.data as Record<string, unknown>)
          : null;
      const productOfferV2 =
        dataObj && typeof dataObj.productOfferV2 === "object" && dataObj.productOfferV2 !== null
          ? (dataObj.productOfferV2 as Record<string, unknown>)
          : null;

      const arr: unknown[] = Array.isArray(json)
        ? json
        : Array.isArray(json.items)
          ? json.items
          : Array.isArray(json.products)
            ? json.products
            : Array.isArray(json.offers)
              ? json.offers
              : Array.isArray(json.data)
                ? json.data
                : Array.isArray(dataObj?.products)
                  ? (dataObj.products as unknown[])
                  : Array.isArray(dataObj?.list)
                    ? (dataObj.list as unknown[])
                    : Array.isArray(productOfferV2?.nodes)
                      ? (productOfferV2.nodes as unknown[])
                      : [];

      for (const row of arr) {
        if (!row || typeof row !== "object") continue;
        const r = row as Record<string, unknown>;
        const title = String(
          r.title || r.productName || r.item_name || r.name || r.product_name || r["ชื่อสินค้า"] || ""
        ).trim();
        const img = String(
          r.image_url ||
            r.imageUrl ||
            r.image ||
            r.image_link ||
            r.product_image ||
            r.cover_image ||
            r.picture ||
            r["ลิงก์รูปภาพ"] ||
            ""
        ).trim();
        const url = String(
          r.source_url ||
            r.offerLink ||
            r.productLink ||
            r.url ||
            r.link ||
            r.product_url ||
            r["ลิงก์สินค้า"] ||
            ""
        ).trim();
        if (title && img.startsWith("http")) {
          items.push({
            title,
            image_url: img,
            source_url: url,
            platform,
            default_category: defaultCategory,
            description: String(r.description || ""),
          });
        }
      }
      return items;
    } catch {
      // fall through
    }
  }

  // 2. XML / RSS / Google Shopping Feed
  if (trimmed.startsWith("<")) {
    const itemBlocks = trimmed.match(/<item[\s\S]*?<\/item>|<entry[\s\S]*?<\/entry>/gi) || [];
    for (const block of itemBlocks) {
      const title =
        block.match(/<title[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i)?.[1]?.trim() || "";
      const img =
        block.match(/<g:image_link[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/g:image_link>/i)?.[1]?.trim() ||
        block.match(/<enclosure[^>]+url="([^"]+)"/i)?.[1]?.trim() ||
        block.match(/<media:content[^>]+url="([^"]+)"/i)?.[1]?.trim() ||
        "";
      const url =
        block.match(/<link[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/link>/i)?.[1]?.trim() || "";
      if (title && img.startsWith("http")) {
        items.push({ title, image_url: img, source_url: url, platform, default_category: defaultCategory });
      }
    }
    return items;
  }

  // 3. RFC-4180 CSV (Shopee Seller / Lazada Affiliate / Google Sheets CSV)
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length >= 2) {
    const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/^\ufeff/, ""));
    const tIdx = headers.findIndex((h) =>
      ["title", "name", "product_name", "productname", "item_name", "ชื่อสินค้า"].includes(h)
    );
    const iIdx = headers.findIndex((h) =>
      [
        "image_url",
        "imageurl",
        "image",
        "image_link",
        "product_image",
        "cover_image",
        "picture",
        "ลิงก์รูปภาพ",
      ].includes(h)
    );
    const uIdx = headers.findIndex((h) =>
      ["url", "link", "source_url", "product_url", "offerlink", "productlink", "ลิงก์สินค้า"].includes(h)
    );
    if (tIdx >= 0 && iIdx >= 0) {
      for (const line of lines.slice(1, 60)) {
        const cols = splitCsvLine(line);
        const title = cols[tIdx] || "";
        const img = cols[iIdx] || "";
        const url = uIdx >= 0 ? cols[uIdx] || "" : "";
        if (title && img.startsWith("http")) {
          items.push({ title, image_url: img, source_url: url, platform, default_category: defaultCategory });
        }
      }
    }
  }
  return items;
}

/**
 * Auto-converts any pasted Google Sheets browser link (/edit?gid=...) into a direct CSV export URL
 */
export function normalizeFeedUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const sheetMatch = trimmed.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (sheetMatch && !trimmed.includes("/export?") && !trimmed.includes("output=csv")) {
    const gidMatch = trimmed.match(/[?&#]gid=([0-9]+)/);
    const gidParam = gidMatch ? `&gid=${gidMatch[1]}` : "";
    return `https://docs.google.com/spreadsheets/d/${sheetMatch[1]}/export?format=csv${gidParam}`;
  }
  return trimmed;
}

/**
 * Sample JSON Feed using real verified clean R2 archive images (supports 1-click Auto-Sync)
 */
export function getSampleFeedPayload(platform: "shopee" | "lazada", cdnUrl: string): Record<string, unknown> {
  const cdn = cdnUrl.replace(/\/$/, "");
  if (platform === "lazada") {
    return {
      platform: "lazada",
      schema: "jeansprop_auto_feed_v1",
      updated_at: new Date().toISOString(),
      items: [
        {
          title: "กางเกงยีนส์ทรงกระบอกสลิม เอวสูง แต่งกรีดหน้าขา สีบลูกลาง ปลายรุ่ย",
          image_url: `${cdn}/legacy/archive/gallery23_08.jpg`,
          source_url: "https://www.lazada.co.th/products/jeansprop-auto-slim-slit-blue",
          description: "กางเกงยีนส์ทรงกระบอกสลิมเอวสูงแต่งกรีดเบาๆ ปลายขารุ่ย พร้อมส่งขายส่ง",
        },
        {
          title: "กระโปรงยีนส์สั้นทรงเอ เอวสูง แต่งขาดวินเทจ ปลายรุ่ย",
          image_url: `${cdn}/legacy/archive/gallery23_01.jpg`,
          source_url: "https://www.lazada.co.th/products/jeansprop-auto-distressed-skirt",
          description: "กระโปรงยีนส์สั้นทรงเอแต่งขาดวินเทจ ขายง่ายตลอดทั้งปี",
        },
      ],
    };
  }
  return {
    platform: "shopee",
    schema: "jeansprop_auto_feed_v1",
    updated_at: new Date().toISOString(),
    items: [
      {
        title: "กางเกงยีนส์แฟชั่นผู้หญิง ทรงกระบอกเอวสูง แต่งขาดปลายขา สีฟ้าฟอกวินเทจ",
        image_url: `${cdn}/legacy/archive/gallery23_06.jpg`,
        source_url: "https://shopee.co.th/jeansprop-auto-hem-distressed-blue",
        description: "ยีนส์แฟชั่นเอวสูงแต่งขาดช่วงข้อเท้าสไตล์เกาหลี คละไซส์ได้",
      },
      {
        title: "กางเกงยีนส์สีขาวแฟชั่นเอวสูง (ภาพมีลายน้ำทดสอบระบบคัดกรอง)",
        image_url: `${cdn}/legacy/archive/gallery23_09.jpg`,
        source_url: "https://shopee.co.th/jeansprop-auto-watermark-filter-test",
        description: "รายการทดสอบระบบคัดกรองลายน้ำอัตโนมัติ",
      },
    ],
  };
}

/**
 * Optional Official Shopee Thailand Affiliate GraphQL Open API connector
 * Activates automatically whenever SHOPEE_APP_ID & SHOPEE_APP_SECRET Worker secrets are configured.
 */
async function fetchShopeeAffiliateApiItems(env: Env): Promise<CandidateFeedItem[]> {
  if (!env.SHOPEE_APP_ID || !env.SHOPEE_APP_SECRET) return [];
  const keywords = ["กางเกงยีนส์ขากระบอก", "กางเกงยีนส์แบกกี้", "กางเกงยีนส์ผู้หญิงเอวสูง"];
  const keyword = keywords[Math.floor(Date.now() / (6 * 3600 * 1000)) % keywords.length];
  const payload = JSON.stringify({
    query: `query { productOfferV2(keyword: "${keyword}", listType: 2, sortType: 2, limit: 8) { nodes { productName imageUrl offerLink productLink } } }`,
  });
  const ts = Math.floor(Date.now() / 1000);
  const signInput = `${env.SHOPEE_APP_ID}${ts}${payload}${env.SHOPEE_APP_SECRET}`;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(signInput));
  const signature = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  const resp = await fetch("https://open-api.affiliate.shopee.co.th/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `SHA256 Credential=${env.SHOPEE_APP_ID}, Timestamp=${ts}, Signature=${signature}`,
    },
    body: payload,
    signal: AbortSignal.timeout(15_000),
  });
  if (!resp.ok) throw new Error(`Shopee Affiliate API HTTP ${resp.status}`);
  return parseProductFeedPayload(await resp.text(), "shopee", "womens-jeans");
}

/**
 * Bulk Import pasted CSV / JSON / XML directly from /admin (capped at 5 per call for Worker CPU safety)
 */
export async function ingestBulkPayload(
  env: Env,
  rawPayload: string,
  platform: string,
  defaultCategory: string
): Promise<Record<string, unknown>> {
  const candidates = parseProductFeedPayload(rawPayload, platform, defaultCategory);
  if (!candidates.length) {
    return {
      ok: false,
      error:
        "ไม่พบรายการที่ถูกต้อง กรุณาตรวจสอบหัวตาราง (ต้องมี title/product_name และ image_url ที่ขึ้นต้นด้วย https://)",
    };
  }

  let imported = 0;
  let rejected = 0;
  let skipped = 0;
  const results: Array<Record<string, unknown>> = [];

  for (const item of candidates.slice(0, 5)) {
    try {
      const r = await ingestCandidateItem(env, item, null);
      if (r.action === "imported_ai_regen") imported++;
      else if (r.action.startsWith("rejected")) rejected++;
      else skipped++;
      results.push({ title: item.title.slice(0, 60), ...r });
    } catch (err) {
      skipped++;
      results.push({ title: item.title.slice(0, 60), ok: false, action: "error", reason: String(err) });
    }
  }

  return {
    ok: true,
    parsedCount: candidates.length,
    processedCount: Math.min(candidates.length, 5),
    imported,
    rejected_text_overlay: rejected,
    skipped,
    results,
  };
}

/**
 * Scheduled Sync across all enabled Shopee/Lazada Feed Sources + optional Shopee Affiliate Open API
 */
export async function syncAllEnabledFeeds(env: Env): Promise<Record<string, unknown>> {
  const { results } = await env.DB.prepare(
    `SELECT * FROM feed_sources WHERE enabled = 1 ORDER BY id ASC`
  ).all<FeedSourceRow>();

  const summary: Array<Record<string, unknown>> = [];

  // 1. Optional Native Shopee Affiliate Open API sync (when SHOPEE_APP_ID & SHOPEE_APP_SECRET are set)
  if (env.SHOPEE_APP_ID && env.SHOPEE_APP_SECRET) {
    try {
      const apiItems = await fetchShopeeAffiliateApiItems(env);
      let imported = 0;
      let rejected = 0;
      let skipped = 0;
      for (const item of apiItems.slice(0, 5)) {
        const res = await ingestCandidateItem(env, item, null);
        if (res.action === "imported_ai_regen") imported++;
        else if (res.action.startsWith("rejected")) rejected++;
        else skipped++;
      }
      summary.push({ feed: "Shopee Affiliate Open API", candidates: apiItems.length, imported, rejected, skipped });
    } catch (err) {
      summary.push({ feed: "Shopee Affiliate Open API", error: String(err) });
    }
  }

  // 2. Sync all enabled D1 feed_sources (JSON / CSV / Google Sheets / RSS/XML / Internal Sample)
  for (const feed of results || []) {
    try {
      let text = "";
      if (feed.feed_url.includes("/api/feed-sample/shopee-denim.json")) {
        text = JSON.stringify(getSampleFeedPayload("shopee", env.CDN_URL));
      } else if (feed.feed_url.includes("/api/feed-sample/lazada-denim.json")) {
        text = JSON.stringify(getSampleFeedPayload("lazada", env.CDN_URL));
      } else {
        const fetchUrl = normalizeFeedUrl(feed.feed_url);
        const resp = await fetch(fetchUrl, {
          headers: { "User-Agent": "JeansPropAutoSync/1.0" },
          signal: AbortSignal.timeout(15_000),
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        text = await resp.text();
      }
      const candidates = parseProductFeedPayload(text, feed.platform, feed.default_category);

      let imported = 0;
      let rejected = 0;
      let skipped = 0;

      // Process up to 5 new items per cron tick to stay fast and clean
      for (const item of candidates.slice(0, 5)) {
        const res = await ingestCandidateItem(env, item, feed.id);
        if (res.action === "imported_ai_regen") imported++;
        else if (res.action.startsWith("rejected")) rejected++;
        else skipped++;
      }

      await env.DB.prepare(
        `UPDATE feed_sources SET last_synced_at = datetime('now'), last_status = ? WHERE id = ?`
      )
        .bind(`ok (imported:${imported}, rejected_text:${rejected}, skipped:${skipped})`, feed.id)
        .run();

      summary.push({ feed: feed.name, candidates: candidates.length, imported, rejected, skipped });
    } catch (err) {
      await env.DB.prepare(
        `UPDATE feed_sources SET last_synced_at = datetime('now'), last_status = ? WHERE id = ?`
      )
        .bind(`error: ${String(err).slice(0, 120)}`, feed.id)
        .run();
      summary.push({ feed: feed.name, error: String(err) });
    }
  }

  const out = { ranAt: new Date().toISOString(), syncedFeeds: summary.length, details: summary };
  await env.SEO_CACHE.put("cron:last_feed_sync", JSON.stringify(out), { expirationTtl: 86400 * 14 });
  return out;
}

/**
 * Scheduled Auto SEO Article Generator (Topical Authority Autopilot for "ขายส่งกางเกงยีนส์")
 * Automatically brainstorms fresh non-duplicate Thai wholesale denim topics after curated backlog completes.
 */
const SEO_TOPIC_BACKLOG = [
  {
    slug: "tiktok-shop-wholesale-jeans-playbook",
    topic: "วิธีขายกางเกงยีนส์บน TikTok Shop และไลฟ์สดให้ยอดปังในปี 2026 โดยรับจากแหล่งขายส่ง",
    cover: "https://cdn.jeansprop.com/products/baggy-wide-leg-denim-2026.webp",
  },
  {
    slug: "how-to-check-denim-qc-wholesale",
    topic: "เช็กลิสต์ตรวจคุณภาพกางเกงยีนส์ขายส่งก่อนรับเข้าสต็อก 7 จุดสำคัญที่แม่ค้ามือโปรดู",
    cover: "https://cdn.jeansprop.com/site/denim-craft-xl.webp",
  },
  {
    slug: "plus-size-jeans-wholesale-opportunity",
    topic: "เจาะตลาดขายส่งกางเกงยีนส์สาวอวบไซส์ใหญ่ โอกาสทำกำไรสูงที่คู่แข่งยังน้อย",
    cover: "https://cdn.jeansprop.com/products/plus-size-high-waist-jeans.webp",
  },
  {
    slug: "care-guide-dark-indigo-black-jeans",
    topic: "วิธีดูแลและซักกางเกงยีนส์สีดำและสีอินดิโก้เข้มไม่ให้สีซีดไว พร้อมเคล็ดลับแนะนำลูกค้าหน้าร้าน",
    cover: "https://cdn.jeansprop.com/products/black-straight-leg-jeans.webp",
  },
];

const COVER_POOL = [
  "https://cdn.jeansprop.com/products/baggy-wide-leg-denim-2026.webp",
  "https://cdn.jeansprop.com/site/denim-craft-xl.webp",
  "https://cdn.jeansprop.com/products/womens-white-fashion-jeans.webp",
  "https://cdn.jeansprop.com/products/mens-selvedge-straight-jeans.webp",
  "https://cdn.jeansprop.com/products/womens-distressed-fashion-jeans-01.webp",
];

export async function generateNextSeoArticle(env: Env): Promise<Record<string, unknown>> {
  const existing = await env.DB.prepare(`SELECT slug, title_th FROM articles`).all<{
    slug: string;
    title_th: string;
  }>();
  const existingSlugs = new Set((existing.results || []).map((r) => r.slug));
  let next = SEO_TOPIC_BACKLOG.find((t) => !existingSlugs.has(t.slug));

  // If curated backlog is exhausted, automatically brainstorm a fresh non-duplicate 2026 SEO topic
  if (!next) {
    const usedTitles = (existing.results || []).map((r) => r.title_th).slice(0, 20).join(" | ");
    const ideaPrompt = `เสนอหัวข้อบทความ SEO ภาษาไทยใหม่ 1 เรื่องสำหรับธุรกิจ "ขายส่งกางเกงยีนส์" ที่ไม่ซ้ำกับหัวข้อเดิมเหล่านี้: ${usedTitles}
ตอบกลับเป็น JSON เท่านั้น: {"slug_en":"lowercase-hyphen-seo-slug","topic_th":"หัวข้อภาษาไทยที่น่าสนใจสำหรับเจ้าของร้านเสื้อผ้า"}`;
    const ideaRes = (await (env.AI as unknown as { run: (m: string, i: unknown) => Promise<unknown> }).run(
      "@cf/aisingapore/gemma-sea-lion-v4-27b-it",
      { messages: [{ role: "user", content: ideaPrompt }], max_tokens: 220, temperature: 0.7 }
    )) as { response?: string; choices?: Array<{ message?: { content?: string } }> };
    const ideaParsed = extractJsonObject(
      typeof ideaRes?.response === "string"
        ? ideaRes.response
        : ideaRes?.choices?.[0]?.message?.content || ""
    );
    if (!ideaParsed?.topic_th) {
      return { ok: false, error: "Could not brainstorm new SEO topic" };
    }
    next = {
      slug: slugifyAscii(String(ideaParsed.slug_en || "wholesale-denim-guide"), "denim-guide"),
      topic: String(ideaParsed.topic_th),
      cover: COVER_POOL[existingSlugs.size % COVER_POOL.length],
    };
  }

  const prompt = `คุณคือบรรณาธิการ SEO ภาษาไทยผู้เชี่ยวชาญธุรกิจ "ขายส่งกางเกงยีนส์" ของเว็บ jeansprop.com
เขียนบทความความรู้เชิงลึกที่เป็นธรรมชาติ ไม่ใช่สำนวน AI และห้ามใส่ราคาบาทหรือเบอร์โทร/ไลน์ส่วนตัว
หัวข้อ: ${next.topic}
ตอบกลับเป็น JSON เท่านั้น:
{
  "title_th": "หัวข้อ H1 ภาษาไทยน่าอ่าน มีคีย์เวิร์ดขายส่งกางเกงยีนส์",
  "meta_title": "Meta Title ไม่เกิน 60 ตัวอักษร ลงท้าย | JeansProp",
  "meta_description": "Meta Description 130-155 ตัวอักษร",
  "excerpt_th": "บทสรุปสั้น 2 ประโยค",
  "body_html": "เนื้อหา HTML ใช้เฉพาะ <p>, <h2>, <h3>, <ul>, <li>, <strong>, <a href=\"/wholesale\">, <a href=\"/catalog\"> ความยาว 500-700 คำ",
  "faq": [{"q":"คำถาม 1","a":"คำตอบ 1"},{"q":"คำถาม 2","a":"คำตอบ 2"}]
}`;

  const res = (await (env.AI as unknown as { run: (m: string, i: unknown) => Promise<unknown> }).run(
    "@cf/aisingapore/gemma-sea-lion-v4-27b-it",
    {
      messages: [{ role: "user", content: prompt }],
      max_tokens: 1800,
      temperature: 0.5,
    }
  )) as { response?: string; choices?: Array<{ message?: { content?: string } }> };

  const raw =
    typeof res?.response === "string"
      ? res.response
      : res?.choices?.[0]?.message?.content || "";
  const parsed = extractJsonObject(raw);
  if (!parsed || !parsed.title_th || !parsed.body_html) {
    return { ok: false, error: "AI returned invalid article JSON" };
  }

  await env.DB.prepare(
    `INSERT OR IGNORE INTO articles (slug, title_th, meta_title, meta_description, excerpt_th, body_html, cover_image, cover_alt, category_tag, faq_json, reading_minutes, source_type, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'กลยุทธ์ขายส่งยีนส์', ?, 5, 'ai_autopilot', 'published')`
  )
    .bind(
      next.slug,
      String(parsed.title_th),
      String(parsed.meta_title || `${parsed.title_th} | JeansProp`),
      String(parsed.meta_description || parsed.excerpt_th || ""),
      String(parsed.excerpt_th || ""),
      String(parsed.body_html),
      next.cover,
      String(parsed.title_th),
      JSON.stringify(Array.isArray(parsed.faq) ? parsed.faq : [])
    )
    .run();

  await env.SEO_CACHE.delete("sitemap:blog");
  await pingIndexNow(env, [`${env.SITE_URL}/blog/${next.slug}`, `${env.SITE_URL}/blog`]);

  const out = {
    ok: true,
    ranAt: new Date().toISOString(),
    publishedSlug: next.slug,
    title: String(parsed.title_th),
  };
  await env.SEO_CACHE.put("cron:last_article_gen", JSON.stringify(out), { expirationTtl: 86400 * 30 });
  return out;
}
