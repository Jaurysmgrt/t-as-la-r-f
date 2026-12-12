-- Plafond de fréquence par visiteur anonyme (hash journalier, non réversible)
ALTER TABLE ad_events ADD COLUMN visitor_hash text;
CREATE INDEX ad_events_visitor_idx ON ad_events(campaign_id, visitor_hash, created_at);
