/**
 * Vidéos officielles YouTube des références du catalogue de départ.
 * Chaque lien est vérifié au moment du remplissage : la vidéo doit exister et son titre doit
 * contenir le mot-clé donné, sinon elle est ignorée (aucune mauvaise vidéo affichée).
 */
export const VIDEO_LINKS: Record<string, [id: string, mustContain: RegExp]> = {
  "gangnam-style": ["9bZkp7q19f0", /gangnam/i],
  "evolution-of-dance": ["dMH0bHeiRNg", /evolution/i],
  "chocolate-rain": ["EwTZ2xpQwpA", /chocolate/i],
  "double-rainbow": ["OQSNhk5ICTI", /rainbow/i],
  "numa-numa": ["KmtzQCSh6xk", /numa/i],
  "keyboard-cat": ["J---aiyznGQ", /keyboard/i],
  "nyan-cat": ["QH2-TGUlwu4", /nyan/i],
  "sneezing-panda": ["FzRH3iTQPrk", /panda/i],
  "what-does-the-fox-say": ["jofNR_WkoCE", /fox/i],
  "despacito": ["kJQP7kiw5Fk", /despacito/i],
  "baby-shark": ["XqZsoesa55w", /shark/i],
  "darude-sandstorm": ["y6120QOlsfU", /sandstorm/i],
  "crazy-frog": ["k85mRPqvMbE", /crazy frog|axel/i],
  "all-star-smash-mouth": ["L_jWHffIx5E", /all star|smash mouth/i],
  "drakeposting": ["uxpDa-c-4Mc", /hotline/i],
  "crab-rave": ["LDU_Txk06tM", /crab/i],
  "shia-just-do-it": ["ZXsQAXx_ao0", /just do it|shia/i],
  "mans-not-hot": ["3M_5oYU-IsU", /not hot/i],
  "taking-the-hobbits-to-isengard": ["uE-1RPDqJAY", /isengard|hobbit/i],
  "badger-badger": ["EIyixC9NsLI", /badger/i],
  "trololo": ["oavMtUWDBTM", /trololo|khil/i],
  "epic-sax-guy": ["kxopViU98Xo", /sax/i],
  "friday-rebecca-black": ["kfVsfOSbJY0", /friday/i],
  "old-town-road": ["w2Ov5jzm3j8", /old town road/i],
  "shooting-stars": ["feA64wXhbjo", /shooting stars/i],
  "youve-been-gnomed": ["6E5m_XtCX3c", /gnome/i],
  "leek-spin": ["1ygdAiDxKfI", /leek|polkka/i],
  "its-corn": ["_caMQpiwiaU", /corn/i],
  "nope-chuck-testa": ["Mnqg8E9RlSs", /chuck testa|nope/i],
  "apt-rose": ["ekr2nIex040", /apt/i],
  "wellerman-sea-shanty": ["qP-7GNoDJ5c", /wellerman/i],
};
