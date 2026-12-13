-- Niveau « marrant » : 0 = fiche encyclopédique, 1 = normale, 2 = drôle, 3 = pépite à envoyer
ALTER TABLE refs ADD COLUMN IF NOT EXISTS fun smallint NOT NULL DEFAULT 1 CHECK (fun BETWEEN 0 AND 3);
UPDATE refs SET fun = CASE
    WHEN origin_label = 'Recensé sur Wikidata' AND (embed_url IS NOT NULL OR thumb_url IS NOT NULL) THEN 1
    ELSE 0 END
  WHERE origin_label IN ('Recensé sur Wikidata', 'Article Wikipédia');
CREATE INDEX IF NOT EXISTS refs_fun_idx ON refs (fun DESC, views DESC) WHERE moderation_status = 'published';
