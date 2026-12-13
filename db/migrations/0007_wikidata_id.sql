-- Lien vers l'élément Wikidata d'une référence (enrichissement et import automatiques)
ALTER TABLE refs ADD COLUMN IF NOT EXISTS wikidata_id text;
CREATE UNIQUE INDEX IF NOT EXISTS refs_wikidata_id_key ON refs (wikidata_id) WHERE wikidata_id IS NOT NULL;
