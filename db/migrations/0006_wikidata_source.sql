-- Source Wikidata : recensement libre (CC0) des memes d'Internet
ALTER TABLE sources DROP CONSTRAINT IF EXISTS sources_connector_check;
ALTER TABLE sources ADD CONSTRAINT sources_connector_check
  CHECK (connector IN ('rss','wikimedia','giphy','tenor','youtube','reddit','internet_archive','wikidata','manual'));
