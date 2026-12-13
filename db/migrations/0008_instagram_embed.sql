-- Intégration officielle des publications et reels Instagram
ALTER TABLE refs DROP CONSTRAINT IF EXISTS refs_embed_provider_check;
ALTER TABLE refs ADD CONSTRAINT refs_embed_provider_check
  CHECK (embed_provider IN ('youtube','giphy','tenor','tiktok','instagram','wikimedia','vimeo','dailymotion'));
