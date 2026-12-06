-- JeansProp D1 Initial Schema (2026-12-06)
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name_th TEXT NOT NULL,
  name_en TEXT NOT NULL,
  h1_th TEXT NOT NULL,
  meta_title TEXT NOT NULL,
  meta_description TEXT NOT NULL,
  intro_th TEXT NOT NULL,
  seo_body_html TEXT NOT NULL DEFAULT '',
  hero_image TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sku TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  title_th TEXT NOT NULL,
  subtitle_th TEXT NOT NULL DEFAULT '',
  category_slug TEXT NOT NULL,
  fit_type TEXT NOT NULL DEFAULT '',
  fabric_spec TEXT NOT NULL DEFAULT '',
  wash_color TEXT NOT NULL DEFAULT '',
  sizes_available TEXT NOT NULL DEFAULT 'S, M, L, XL (เอว 25-32 นิ้ว)',
  moq_note TEXT NOT NULL DEFAULT 'คละแบบ คละไซส์ได้ — ขอเรทราคาส่งผ่านแบบฟอร์ม',
  description_th TEXT NOT NULL,
  highlights_json TEXT NOT NULL DEFAULT '[]',
  image_url TEXT NOT NULL,
  image_sm_url TEXT NOT NULL,
  image_alt TEXT NOT NULL,
  source_platform TEXT NOT NULL DEFAULT 'legacy_gbp',
  source_url TEXT DEFAULT '',
  source_raw_image TEXT DEFAULT '',
  ai_vision_status TEXT NOT NULL DEFAULT 'ai_regenerated',
  ai_regenerated INTEGER NOT NULL DEFAULT 1,
  legacy_post_id TEXT DEFAULT NULL,
  featured INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_products_cat_status ON products(category_slug, status);
CREATE INDEX IF NOT EXISTS idx_products_featured ON products(featured, status);
CREATE INDEX IF NOT EXISTS idx_products_legacy ON products(legacy_post_id);

CREATE TABLE IF NOT EXISTS articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title_th TEXT NOT NULL,
  meta_title TEXT NOT NULL,
  meta_description TEXT NOT NULL,
  excerpt_th TEXT NOT NULL,
  body_html TEXT NOT NULL,
  cover_image TEXT NOT NULL,
  cover_alt TEXT NOT NULL,
  category_tag TEXT NOT NULL DEFAULT 'คู่มือขายส่งยีนส์',
  faq_json TEXT NOT NULL DEFAULT '[]',
  reading_minutes INTEGER NOT NULL DEFAULT 5,
  source_type TEXT NOT NULL DEFAULT 'editorial',
  status TEXT NOT NULL DEFAULT 'published',
  published_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_articles_status_date ON articles(status, published_at DESC);

CREATE TABLE IF NOT EXISTS legacy_redirects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_path TEXT NOT NULL UNIQUE,
  target_path TEXT NOT NULL,
  status_code INTEGER NOT NULL DEFAULT 301,
  note TEXT NOT NULL DEFAULT '',
  hit_count INTEGER NOT NULL DEFAULT 0,
  last_hit_at TEXT DEFAULT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS legacy_hits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  path TEXT NOT NULL UNIQUE,
  query_sample TEXT DEFAULT '',
  referer TEXT DEFAULT '',
  user_agent TEXT DEFAULT '',
  hit_count INTEGER NOT NULL DEFAULT 1,
  first_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
  resolved INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL DEFAULT 'ลูกค้าขายส่ง',
  rating INTEGER NOT NULL DEFAULT 5,
  review_text TEXT NOT NULL,
  source_label TEXT NOT NULL DEFAULT 'Google Business Review',
  review_date TEXT NOT NULL,
  verified INTEGER NOT NULL DEFAULT 1,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS inquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ref_code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  contact_channel TEXT NOT NULL,
  contact_value TEXT NOT NULL,
  customer_email TEXT DEFAULT '',
  business_type TEXT NOT NULL DEFAULT 'ร้านค้าออนไลน์ / ไลฟ์สด',
  quantity_tier TEXT NOT NULL,
  selected_items_json TEXT NOT NULL DEFAULT '[]',
  message TEXT DEFAULT '',
  source_page TEXT DEFAULT '/',
  ip_country TEXT DEFAULT '',
  email_status TEXT NOT NULL DEFAULT 'pending',
  email_error TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_inquiries_created ON inquiries(created_at DESC);

CREATE TABLE IF NOT EXISTS feed_sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  platform TEXT NOT NULL,
  feed_url TEXT NOT NULL UNIQUE,
  default_category TEXT NOT NULL DEFAULT 'womens-jeans',
  enabled INTEGER NOT NULL DEFAULT 1,
  last_synced_at TEXT DEFAULT NULL,
  last_status TEXT DEFAULT 'ready',
  items_imported INTEGER NOT NULL DEFAULT 0,
  items_rejected_text INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ingestion_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id INTEGER DEFAULT NULL,
  platform TEXT NOT NULL,
  source_title TEXT NOT NULL,
  source_url TEXT DEFAULT '',
  source_image_url TEXT DEFAULT '',
  vision_has_text INTEGER NOT NULL DEFAULT 0,
  vision_is_jeans INTEGER NOT NULL DEFAULT 1,
  vision_reason TEXT DEFAULT '',
  action_taken TEXT NOT NULL,
  product_slug TEXT DEFAULT '',
  generated_image_url TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_ingestion_created ON ingestion_logs(created_at DESC);
