-- T'as la ref ? — schéma initial
-- Extensions : dans le schéma « extensions » s'il existe (Supabase), sinon « public »
DO $$
DECLARE
  sch text := CASE WHEN EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'extensions') THEN 'extensions' ELSE 'public' END;
  ext text;
BEGIN
  FOREACH ext IN ARRAY ARRAY['pg_trgm', 'unaccent', 'fuzzystrmatch', 'citext', 'vector'] LOOP
    EXECUTE format('CREATE EXTENSION IF NOT EXISTS %I SCHEMA %I', ext, sch);
  END LOOP;
END $$;

-- Configurations de recherche plein texte sans accents (dictionnaire unaccent là où l'extension est installée)
DO $$
DECLARE
  sch text := (SELECT n.nspname FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace WHERE e.extname = 'unaccent');
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_ts_config WHERE cfgname = 'fr_unaccent') THEN
    CREATE TEXT SEARCH CONFIGURATION public.fr_unaccent (COPY = french);
    EXECUTE format('ALTER TEXT SEARCH CONFIGURATION public.fr_unaccent ALTER MAPPING FOR hword, hword_part, word WITH %I.unaccent, french_stem', sch);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_ts_config WHERE cfgname = 'simple_unaccent') THEN
    CREATE TEXT SEARCH CONFIGURATION public.simple_unaccent (COPY = simple);
    EXECUTE format('ALTER TEXT SEARCH CONFIGURATION public.simple_unaccent ALTER MAPPING FOR hword, hword_part, word WITH %I.unaccent, simple', sch);
  END IF;
  -- unaccent() n'est pas IMMUTABLE : enveloppe indexable
  EXECUTE 'CREATE OR REPLACE FUNCTION public.f_unaccent(text) RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT AS '
    || quote_literal(format('SELECT %I.unaccent(%L::regdictionary, $1)', sch, sch || '.unaccent'));
END $$;

-- ───────────── Utilisateurs & sessions ─────────────
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email citext NOT NULL UNIQUE,
  username citext NOT NULL UNIQUE CHECK (username ~ '^[a-zA-Z0-9_.-]{3,30}$'),
  password_hash text NOT NULL,
  display_name text,
  bio text CHECK (char_length(bio) <= 280),
  avatar_media_id uuid,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user','contributor','moderator','editor','admin')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','deleted')),
  suspended_reason text,
  email_verified_at timestamptz,
  totp_secret text,
  totp_enabled_at timestamptz,
  preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  deletion_requested_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  id text PRIMARY KEY,                 -- SHA-256 du jeton, jamais le jeton
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  studio_verified_at timestamptz,      -- 2FA validée pour le studio
  user_agent text,
  ip_hash text
);
CREATE INDEX sessions_user_idx ON sessions(user_id);

CREATE TABLE email_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('verify','reset')),
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE outbox_emails (           -- boîte d'envoi (dev / sans fournisseur)
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  to_email text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','failed','logged')),
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ───────────── Médias ─────────────
CREATE TABLE media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('image','gif','video')),
  storage_key text NOT NULL,
  thumb_key text,
  poster_key text,
  mime text NOT NULL,
  bytes integer NOT NULL,
  width integer,
  height integer,
  duration_ms integer,
  sha256 text NOT NULL,
  dhash bigint,
  dominant_color text,
  has_alpha boolean NOT NULL DEFAULT false,
  ocr_text text,
  visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('public','private')),
  status text NOT NULL DEFAULT 'processing' CHECK (status IN ('processing','ready','failed','blocked')),
  error text,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX media_sha_idx ON media(sha256);
CREATE INDEX media_dhash_idx ON media(dhash);
ALTER TABLE users ADD CONSTRAINT users_avatar_fk FOREIGN KEY (avatar_media_id) REFERENCES media(id) ON DELETE SET NULL;

-- ───────────── Catalogue ─────────────
CREATE TABLE categories (
  id serial PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  position integer NOT NULL DEFAULT 0
);

CREATE TABLE refs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  context text,
  media_type text NOT NULL DEFAULT 'image' CHECK (media_type IN ('image','gif','video','text')),
  primary_media_id uuid REFERENCES media(id) ON DELETE SET NULL,
  external_url text,
  embed_url text,
  language text NOT NULL DEFAULT 'fr',
  origin_label text,
  origin_platform text,
  origin_country text,
  era_start integer,
  era_end integer,
  origin_status text NOT NULL DEFAULT 'unknown' CHECK (origin_status IN ('confirmed','estimated','unknown')),
  metadata_status text NOT NULL DEFAULT 'manual' CHECK (metadata_status IN ('manual','ai_suggested','verified')),
  moderation_status text NOT NULL DEFAULT 'draft' CHECK (moderation_status IN ('draft','pending','published','rejected','archived')),
  is_sticker boolean NOT NULL DEFAULT false,
  sensitive boolean NOT NULL DEFAULT false,
  rights_status text NOT NULL DEFAULT 'link_only' CHECK (rights_status IN ('link_only','licensed','user_owned','fair_use_review','takedown')),
  license text,
  views integer NOT NULL DEFAULT 0,
  shares integer NOT NULL DEFAULT 0,
  search_text text NOT NULL DEFAULT '',
  phonetic text NOT NULL DEFAULT '',
  search_tsv tsvector,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  archived_at timestamptz
);
CREATE INDEX refs_tsv_idx ON refs USING gin(search_tsv);
CREATE INDEX refs_trgm_idx ON refs USING gin(search_text gin_trgm_ops);
CREATE INDEX refs_phon_idx ON refs USING gin(phonetic gin_trgm_ops);
CREATE INDEX refs_status_idx ON refs(moderation_status, published_at DESC);

CREATE TABLE ref_terms (
  id bigserial PRIMARY KEY,
  ref_id uuid NOT NULL REFERENCES refs(id) ON DELETE CASCADE,
  term text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('alias','quote','keyword','misspelling','character','emotion','situation','work','person')),
  lang text,
  UNIQUE (ref_id, kind, term)
);
CREATE INDEX ref_terms_ref_idx ON ref_terms(ref_id);
CREATE INDEX ref_terms_trgm_idx ON ref_terms USING gin(f_unaccent(lower(term)) gin_trgm_ops);

CREATE TABLE ref_categories (
  ref_id uuid NOT NULL REFERENCES refs(id) ON DELETE CASCADE,
  category_id integer NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  PRIMARY KEY (ref_id, category_id)
);

CREATE TABLE ref_media (               -- médias additionnels (variantes visuelles)
  ref_id uuid NOT NULL REFERENCES refs(id) ON DELETE CASCADE,
  media_id uuid NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  label text,
  position integer NOT NULL DEFAULT 0,
  PRIMARY KEY (ref_id, media_id)
);

CREATE TABLE ref_relations (
  from_id uuid NOT NULL REFERENCES refs(id) ON DELETE CASCADE,
  to_id uuid NOT NULL REFERENCES refs(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('variant','remix','crop','translation','subtitle','video_version','community_version','same_origin','related')),
  note text,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (from_id, to_id, kind),
  CHECK (from_id <> to_id)
);

CREATE TABLE ref_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref_id uuid NOT NULL REFERENCES refs(id) ON DELETE CASCADE,
  url text NOT NULL,
  label text,
  kind text NOT NULL DEFAULT 'reference' CHECK (kind IN ('original','reference','archive','license','article')),
  license text,
  attribution text,
  verified boolean NOT NULL DEFAULT false,
  last_checked_at timestamptz,
  last_status integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE transcripts (
  id bigserial PRIMARY KEY,
  ref_id uuid NOT NULL REFERENCES refs(id) ON DELETE CASCADE,
  start_ms integer,
  end_ms integer,
  text text NOT NULL,
  lang text,
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','asr','subtitles','ocr'))
);
CREATE INDEX transcripts_ref_idx ON transcripts(ref_id);

CREATE TABLE ref_embeddings (
  ref_id uuid NOT NULL REFERENCES refs(id) ON DELETE CASCADE,
  provider text NOT NULL,
  model text NOT NULL,
  content_hash text NOT NULL,
  embedding vector NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (ref_id, provider, model)
);

CREATE TABLE embedding_cache (          -- évite de recalculer une requête déjà vue
  provider text NOT NULL,
  model text NOT NULL,
  text_hash text NOT NULL,
  embedding vector NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (provider, model, text_hash)
);

-- ───────────── Bibliothèque personnelle ─────────────
CREATE TABLE favorites (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ref_id uuid NOT NULL REFERENCES refs(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, ref_id)
);

CREATE TABLE collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid REFERENCES users(id) ON DELETE CASCADE,
  slug text NOT NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 80),
  description text CHECK (char_length(description) <= 500),
  visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','unlisted','public')),
  is_editorial boolean NOT NULL DEFAULT false,
  is_sticker_pack boolean NOT NULL DEFAULT false,
  cover_ref_id uuid REFERENCES refs(id) ON DELETE SET NULL,
  share_token text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, slug)
);
CREATE UNIQUE INDEX collections_editorial_slug ON collections(slug) WHERE owner_id IS NULL;

CREATE TABLE collection_items (
  collection_id uuid NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  ref_id uuid NOT NULL REFERENCES refs(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  added_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (collection_id, ref_id)
);

CREATE TABLE search_history (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  query text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX search_history_user_idx ON search_history(user_id, created_at DESC);

-- ───────────── Contributions & modération ─────────────
CREATE TABLE contributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  kind text NOT NULL DEFAULT 'new_ref' CHECK (kind IN ('new_ref','edit_ref','source')),
  ref_id uuid REFERENCES refs(id) ON DELETE SET NULL,
  media_id uuid REFERENCES media(id) ON DELETE SET NULL,
  payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','changes_requested')),
  reviewer_id uuid REFERENCES users(id) ON DELETE SET NULL,
  review_note text,
  duplicate_of uuid REFERENCES refs(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);
CREATE INDEX contributions_status_idx ON contributions(status, created_at);

CREATE TABLE reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid REFERENCES users(id) ON DELETE SET NULL,
  target_type text NOT NULL CHECK (target_type IN ('ref','user','collection')),
  target_id uuid NOT NULL,
  reason text NOT NULL CHECK (reason IN ('copyright','sensitive','harassment','illegal','dangerous','misleading','wrong_info','duplicate','other')),
  details text CHECK (char_length(details) <= 2000),
  contact_email text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved','dismissed')),
  resolution text,
  resolved_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);
CREATE INDEX reports_status_idx ON reports(status, created_at);

CREATE TABLE audit_log (
  id bigserial PRIMARY KEY,
  actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  action text NOT NULL,
  target_type text,
  target_id text,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_log_created_idx ON audit_log(created_at DESC);
CREATE INDEX audit_log_target_idx ON audit_log(target_type, target_id);

-- ───────────── Mesure (respectueuse de la vie privée) ─────────────
CREATE TABLE search_log (
  id bigserial PRIMARY KEY,
  query text NOT NULL,
  normalized text NOT NULL,
  mode text NOT NULL DEFAULT 'text',
  results_count integer NOT NULL,
  top_ref_id uuid REFERENCES refs(id) ON DELETE SET NULL,
  clicked_ref_id uuid REFERENCES refs(id) ON DELETE SET NULL,
  latency_ms integer,
  visitor_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX search_log_created_idx ON search_log(created_at DESC);
CREATE INDEX search_log_zero_idx ON search_log(created_at DESC) WHERE results_count = 0;

CREATE TABLE events (
  id bigserial PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('view','share','copy_image','copy_link','download','favorite','collect','sticker','click_result')),
  ref_id uuid REFERENCES refs(id) ON DELETE CASCADE,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  visitor_hash text,             -- hash journalier salé, non réversible
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX events_kind_created_idx ON events(kind, created_at DESC);
CREATE INDEX events_ref_created_idx ON events(ref_id, created_at DESC);

-- ───────────── Sources, ingestion, automatisations ─────────────
CREATE TABLE sources (
  id serial PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  connector text NOT NULL CHECK (connector IN ('rss','wikimedia','giphy','tenor','youtube','reddit','internet_archive','manual')),
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  enabled boolean NOT NULL DEFAULT false,
  access_mode text NOT NULL,
  limits text,
  reuse_terms text,
  reliability integer NOT NULL DEFAULT 3 CHECK (reliability BETWEEN 1 AND 5),
  requires_key text,              -- nom de la variable d'environnement attendue
  sync_interval_minutes integer NOT NULL DEFAULT 360,
  status text NOT NULL DEFAULT 'idle' CHECK (status IN ('idle','ok','error','missing_credentials','disabled')),
  last_sync_at timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE source_items (
  id bigserial PRIMARY KEY,
  source_id integer NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  external_id text NOT NULL,
  url text,
  title text,
  summary text,
  media_url text,
  author text,
  published_at timestamptz,
  raw jsonb,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','imported','ignored','duplicate')),
  ref_id uuid REFERENCES refs(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source_id, external_id)
);
CREATE INDEX source_items_created_idx ON source_items(created_at DESC);

CREATE TABLE sync_runs (
  id bigserial PRIMARY KEY,
  source_id integer NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  status text NOT NULL DEFAULT 'running' CHECK (status IN ('running','ok','error')),
  fetched integer NOT NULL DEFAULT 0,
  created integer NOT NULL DEFAULT 0,
  error text
);

CREATE TABLE jobs (
  id bigserial PRIMARY KEY,
  kind text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','done','failed','cancelled')),
  attempts integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 3,
  run_at timestamptz NOT NULL DEFAULT now(),
  locked_at timestamptz,
  started_at timestamptz,
  finished_at timestamptz,
  last_error text,
  result jsonb,
  logs text[] NOT NULL DEFAULT '{}',
  automation_id integer,
  dedupe_key text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jobs_queue_idx ON jobs(status, run_at);
CREATE UNIQUE INDEX jobs_dedupe_idx ON jobs(dedupe_key) WHERE status IN ('queued','running');

CREATE TABLE automations (
  id serial PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  job_kind text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  interval_minutes integer NOT NULL CHECK (interval_minutes >= 5),
  enabled boolean NOT NULL DEFAULT false,
  alert_on_failure boolean NOT NULL DEFAULT true,
  last_run_at timestamptz,
  next_run_at timestamptz,
  last_status text
);
ALTER TABLE jobs ADD CONSTRAINT jobs_automation_fk FOREIGN KEY (automation_id) REFERENCES automations(id) ON DELETE SET NULL;

CREATE TABLE alerts (
  id bigserial PRIMARY KEY,
  level text NOT NULL CHECK (level IN ('info','warning','error')),
  message text NOT NULL,
  context jsonb NOT NULL DEFAULT '{}'::jsonb,
  acknowledged_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ───────────── Tendances ─────────────
CREATE TABLE trends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,         -- terme ou cluster normalisé
  label text NOT NULL,
  status text NOT NULL DEFAULT 'detected' CHECK (status IN ('detected','validated','rejected','featured')),
  score numeric(8,3),
  confidence text NOT NULL DEFAULT 'insufficient' CHECK (confidence IN ('insufficient','low','medium','high')),
  velocity numeric(10,3),
  sources_count integer NOT NULL DEFAULT 0,
  mentions_window integer NOT NULL DEFAULT 0,
  mentions_baseline numeric(10,3) NOT NULL DEFAULT 0,
  series jsonb NOT NULL DEFAULT '[]'::jsonb,
  evidence jsonb NOT NULL DEFAULT '[]'::jsonb,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_computed_at timestamptz NOT NULL DEFAULT now(),
  reviewed_by uuid REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE trend_refs (
  trend_id uuid NOT NULL REFERENCES trends(id) ON DELETE CASCADE,
  ref_id uuid NOT NULL REFERENCES refs(id) ON DELETE CASCADE,
  PRIMARY KEY (trend_id, ref_id)
);

-- ───────────── Éditorial ─────────────
CREATE TABLE editorial_slots (
  id serial PRIMARY KEY,
  zone text NOT NULL CHECK (zone IN ('home_hero','home_picks','home_collections','explore_banner')),
  ref_id uuid REFERENCES refs(id) ON DELETE CASCADE,
  collection_id uuid REFERENCES collections(id) ON DELETE CASCADE,
  trend_id uuid REFERENCES trends(id) ON DELETE CASCADE,
  headline text,
  body text,
  position integer NOT NULL DEFAULT 0,
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ───────────── Publicité (désactivée par défaut) ─────────────
CREATE TABLE advertisers (
  id serial PRIMARY KEY,
  name text NOT NULL,
  contact_email text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ad_campaigns (
  id serial PRIMARY KEY,
  advertiser_id integer NOT NULL REFERENCES advertisers(id) ON DELETE CASCADE,
  name text NOT NULL,
  placement text NOT NULL CHECK (placement IN ('search_results','explore_feed','home_editorial')),
  format text NOT NULL CHECK (format IN ('card','banner')),
  creative jsonb NOT NULL,          -- {headline, body, url, image_media_id}
  targeting jsonb NOT NULL DEFAULT '{}'::jsonb, -- {languages:[], categories:[]} ; aucun ciblage personnel
  starts_at timestamptz,
  ends_at timestamptz,
  budget_cents integer,
  frequency_cap integer NOT NULL DEFAULT 3,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','paused','ended')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ad_events (
  id bigserial PRIMARY KEY,
  campaign_id integer NOT NULL REFERENCES ad_campaigns(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('impression','click')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ad_events_campaign_idx ON ad_events(campaign_id, created_at);

-- ───────────── Réglages & limites ─────────────
CREATE TABLE settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE rate_limits (
  key text PRIMARY KEY,
  window_start timestamptz NOT NULL,
  count integer NOT NULL
);

CREATE TABLE ai_usage (
  id bigserial PRIMARY KEY,
  provider text NOT NULL,
  model text NOT NULL,
  operation text NOT NULL,
  units integer NOT NULL,
  cost_micro_usd integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
