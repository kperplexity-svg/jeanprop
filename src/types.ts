export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  MEDIA_BUCKET: R2Bucket;
  SEO_CACHE: KVNamespace;
  AI: Ai;
  LEAD_EMAIL: SendEmail;
  SITE_URL: string;
  CDN_URL: string;
  SITE_NAME: string;
  LEAD_TO_EMAIL: string;
  LEAD_FROM_EMAIL: string;
  TURNSTILE_SITEKEY: string;
  TURNSTILE_HOSTNAMES: string;
  INDEXNOW_KEY: string;
  TURNSTILE_SECRET?: string;
  ADMIN_TOKEN?: string;
  SHOPEE_APP_ID?: string;
  SHOPEE_APP_SECRET?: string;
  CONTENTPEN_WEBHOOK_SECRET?: string;
}

export interface CategoryRow {
  id: number;
  slug: string;
  name_th: string;
  name_en: string;
  h1_th: string;
  meta_title: string;
  meta_description: string;
  intro_th: string;
  seo_body_html: string;
  hero_image: string;
  sort_order: number;
  active: number;
  product_count?: number;
}

export interface ProductRow {
  id: number;
  sku: string;
  slug: string;
  title_th: string;
  subtitle_th: string;
  category_slug: string;
  fit_type: string;
  fabric_spec: string;
  wash_color: string;
  sizes_available: string;
  moq_note: string;
  description_th: string;
  highlights_json: string;
  image_url: string;
  image_sm_url: string;
  image_alt: string;
  source_platform: string;
  source_url: string;
  source_raw_image: string;
  ai_vision_status: string;
  ai_regenerated: number;
  legacy_post_id: string | null;
  featured: number;
  status: string;
  created_at: string;
  updated_at: string;
  category_name_th?: string;
}

export interface ArticleRow {
  id: number;
  slug: string;
  title_th: string;
  meta_title: string;
  meta_description: string;
  excerpt_th: string;
  body_html: string;
  cover_image: string;
  cover_alt: string;
  category_tag: string;
  faq_json: string;
  reading_minutes: number;
  source_type: string;
  status: string;
  published_at: string;
  updated_at: string;
}

export interface ReviewRow {
  id: number;
  author_name: string;
  author_role: string;
  rating: number;
  review_text: string;
  source_label: string;
  review_date: string;
  verified: number;
  active: number;
}

export interface LegacyRedirectRow {
  id: number;
  source_path: string;
  target_path: string;
  status_code: number;
  note: string;
  hit_count: number;
  last_hit_at: string | null;
}

export interface InquiryRow {
  id: number;
  ref_code: string;
  customer_name: string;
  contact_channel: string;
  contact_value: string;
  customer_email: string;
  business_type: string;
  quantity_tier: string;
  selected_items_json: string;
  message: string;
  source_page: string;
  ip_country: string;
  email_status: string;
  email_error: string;
  created_at: string;
}

export interface FeedSourceRow {
  id: number;
  name: string;
  platform: string;
  feed_url: string;
  default_category: string;
  enabled: number;
  last_synced_at: string | null;
  last_status: string;
  items_imported: number;
  items_rejected_text: number;
  created_at: string;
}

export interface IngestionLogRow {
  id: number;
  source_id: number | null;
  platform: string;
  source_title: string;
  source_url: string;
  source_image_url: string;
  vision_has_text: number;
  vision_is_jeans: number;
  vision_reason: string;
  action_taken: string;
  product_slug: string;
  generated_image_url: string;
  created_at: string;
}

export interface FaqItem {
  q: string;
  a: string;
}
