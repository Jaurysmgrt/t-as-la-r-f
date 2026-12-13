-- Visuels intégrés depuis les plateformes officielles (sans réhébergement) : miniature, aperçu animé, attribution
ALTER TABLE refs ADD COLUMN IF NOT EXISTS thumb_url text;
ALTER TABLE refs ADD COLUMN IF NOT EXISTS preview_url text;
ALTER TABLE refs ADD COLUMN IF NOT EXISTS embed_provider text CHECK (embed_provider IN ('youtube','giphy','tenor','tiktok','wikimedia','vimeo','dailymotion'));
ALTER TABLE refs ADD COLUMN IF NOT EXISTS attribution text;
