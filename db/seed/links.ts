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

/** Vidéos TikTok et Instagram d'origine (ou reprise de référence), lues dans le lecteur officiel intégré. */
export const SOCIAL_LINKS: Record<string, string> = {
  "very-demure": "https://www.tiktok.com/@joolieannie/video/7404885268412566830",
  "wellerman-sea-shanty": "https://www.tiktok.com/@nathanevanss/video/6910995345421962498",
  "kombucha-girl": "https://www.tiktok.com/@brittany_broski/video/6722234609188310277",
  "girl-dinner": "https://www.tiktok.com/@liviemaher/video/7232130214506057003",
  "pedro-raccoon": "https://www.tiktok.com/@justinwonnink/video/7357119478032764193",
  "its-corn": "https://www.tiktok.com/@recesstherapy/video/7135854415000423722",
  "le-poisson-steve": "https://www.tiktok.com/@vigzvigz/video/7488800734520036630",
  "aura-farming-pacu-jalur": "https://www.tiktok.com/@pacu.jalur.story/video/7522032416689556743",
  "punch-the-monkey": "https://www.tiktok.com/@abcnewslive/video/7609355722727427342",
  "moo-deng": "https://www.tiktok.com/@bbcnews/video/7414184365233655072",
  "saratoga-morning-routine": "https://www.tiktok.com/@dailymail/video/7485421516427906350",
};
