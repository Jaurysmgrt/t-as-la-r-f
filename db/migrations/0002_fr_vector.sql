-- Vecteur français séparé : évite qu'une racine française (« dans ») croise un mot indexé tel quel.
ALTER TABLE refs ADD COLUMN search_tsv_fr tsvector;
CREATE INDEX refs_tsv_fr_idx ON refs USING gin(search_tsv_fr);
