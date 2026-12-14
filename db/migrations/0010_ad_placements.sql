-- Emplacements publicitaires intégrés à la nouvelle mise en page : vignette dans les murs, encart sur la fiche
ALTER TABLE ad_campaigns DROP CONSTRAINT IF EXISTS ad_campaigns_placement_check;
ALTER TABLE ad_campaigns ADD CONSTRAINT ad_campaigns_placement_check
  CHECK (placement IN ('search_results','explore_feed','home_editorial','feed','ref_page'));
