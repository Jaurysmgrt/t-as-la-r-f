/**
 * Normalisation du texte, clés phonétiques et analyse de requête.
 * Fonctions pures, sans base de données : testées dans tests/text.test.ts.
 */

export function stripAccents(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** minuscules, sans accents, ponctuation → espaces, apostrophes et élisions gérées */
export function normalize(s: string): string {
  return stripAccents(s.toLowerCase())
    .replace(/[’'`´]/g, " ")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const STOPWORDS = new Set(
  (
    // français
    "le la les l un une des de du d et ou a au aux en dans sur sous pour par avec sans ce cet cette ces " +
    "qui que quoi qu dont ou est c ca cela ceci il elle ils elles on je tu nous vous me te se mon ma mes ton ta tes son sa ses " +
    "leur leurs y ne pas plus tres trop bien comme quand alors donc mais si fait faire font fais " +
    "meme quelque quelqu chose truc genre style sorte espece " +
    "cherche recherche retrouve trouver souviens rappelle sais connais " +
    "video image photo gif meme memes extrait scene ref reference mec gars type meuf personnage dit dire disait fait " +
    // anglais
    "the a an of and or to in on at for with without is are was were be been this that these those it its " +
    "i you he she they we me my your his her their what which who where when how like some something thing kind sort " +
    "looking find remember video image picture clip"
  ).split(/\s+/),
);

/** Mots porteurs de sens, une fois retirés les mots outils et les tournures de recherche. */
export function contentTokens(s: string): string[] {
  return normalize(s)
    .split(" ")
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

/** Racine légère : retire les terminaisons de genre et de nombre (choquée → choqu). Garde au moins 5 lettres. */
export function lightStem(w: string): string {
  const r = w.replace(/(ees|ee|es|e|s|x)$/, "");
  return r.length >= 5 ? r : w;
}

/** Mots porteurs avec leurs accents (pour la racinisation française, plus juste avec les accents). */
export function contentTokensAccented(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[’'`´-]/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(stripAccents(t)));
}

/**
 * Clé phonétique « à la française », tolérante aux fautes courantes
 * (kamelott → kamelo, Kaamelott → kamelo ; filosofie → filosofi ; phénomène → fenomen).
 * Volontairement simple et déterministe.
 */
export function phoneticKey(word: string): string {
  let w = stripAccents(word.toLowerCase()).replace(/[^a-z]/g, "");
  if (!w) return "";
  if (/^\d+$/.test(word)) return word;
  const rules: Array<[RegExp, string]> = [
    [/ph/g, "f"],
    [/th/g, "t"],
    [/sch/g, "ch"],
    [/sh/g, "ch"],
    [/ck/g, "k"],
    [/qu/g, "k"],
    [/q/g, "k"],
    [/c(?=[eiy])/g, "s"],
    [/ch/g, "§"],
    [/c/g, "k"],
    [/§/g, "ch"],
    [/g(?=[eiy])/g, "j"],
    [/gu(?=[eiy])/g, "g"],
    [/w/g, "v"],
    [/y/g, "i"],
    [/z/g, "s"],
    [/x$/g, ""],
    [/x/g, "ks"],
    [/(?<!c)h/g, ""],
    [/eau/g, "o"],
    [/au/g, "o"],
    [/oo/g, "u"],
    [/ou/g, "u"],
    [/(ai|ei)/g, "e"],
    [/(an|am|en|em)(?![aeiou])/g, "@"],
    [/(ain|ein|in|im|un|um)(?![aeiou])/g, "1"],
    [/(er|ez|et|es)$/g, "e"],
    [/([^aeiou])e$/g, "$1"],
    [/[stdp]$/g, ""],
    [/(.)\1+/g, "$1"],
  ];
  for (const [re, rep] of rules) w = w.replace(re, rep);
  // supprime les voyelles doublées restantes (kaa → ka)
  w = w.replace(/([aeiou])\1+/g, "$1");
  return w || stripAccents(word.toLowerCase());
}

export function phoneticText(s: string): string {
  return normalize(s)
    .split(" ")
    .filter(Boolean)
    .map(phoneticKey)
    .filter(Boolean)
    .join(" ");
}

/**
 * Lexique de concepts : relie des formulations approximatives aux étiquettes
 * du catalogue (émotions, situations, actions). Bilingue FR/EN.
 * Chaque groupe est une famille de mots qui doivent se retrouver mutuellement.
 */
export const CONCEPTS: Record<string, string[]> = {
  crier: ["crie", "crier", "cri", "hurle", "hurler", "hurlement", "gueule", "gueuler", "scream", "screaming", "yell", "yelling", "shout", "shouting"],
  choc: ["choque", "choquee", "choc", "surpris", "surprise", "stupefait", "sidere", "bouche bee", "shocked", "shock", "surprised", "stunned", "omg"],
  deception: ["decu", "decue", "deception", "degoute", "blase", "disappointed", "disappointment", "letdown"],
  silence: ["rien dire", "dit rien", "muet", "silence", "silencieux", "sans un mot", "speechless", "silent"],
  gene: ["gene", "genant", "malaise", "awkward", "cringe", "embarrasse", "embarrassed", "sourire gene", "sourire force"],
  regard: ["regarde", "regard", "fixe", "fixer", "zieute", "louche", "stare", "staring", "look", "looking", "side eye", "camera"],
  bizarre: ["bizarre", "chelou", "etrange", "weird", "strange", "odd", "suspicious", "suspect", "louche"],
  rire: ["rire", "rigole", "mdr", "ptdr", "lol", "fou rire", "laugh", "laughing", "lmao"],
  pleurer: ["pleure", "pleurer", "larmes", "triste", "cry", "crying", "sad", "tears"],
  colere: ["colere", "enerve", "rage", "furieux", "vener", "angry", "rage", "furious", "mad"],
  tomber: ["tombe", "tomber", "chute", "glisse", "gamelle", "fall", "falling", "trip", "fail"],
  danser: ["danse", "danser", "dance", "dancing", "choregraphie", "groove"],
  chien: ["chien", "toutou", "dog", "doggo", "puppy", "chiot", "shiba"],
  chat: ["chat", "chaton", "cat", "kitty", "kitten", "minou"],
  feu: ["feu", "incendie", "flammes", "fire", "burning", "brule"],
  impossible: ["impossible", "pas possible", "incroyable", "c est pas possible", "no way", "unbelievable", "cant be"],
  approbation: ["d accord", "ok", "valide", "approuve", "pouce", "approve", "agree", "thumbs up", "nice"],
  refus: ["non", "refus", "nope", "no", "nah", "jamais"],
  fierte: ["fier", "fierte", "proud", "satisfait", "smug"],
  confusion: ["confus", "perdu", "comprend pas", "pas compris", "confused", "lost", "math", "calcul"],
  peur: ["peur", "effraye", "terrifie", "scared", "afraid", "fear", "panique", "panic"],
  infidelite: ["regarde une autre", "infidele", "copine jalouse", "distracted", "jaloux", "jalousie"],
  travail: ["travail", "boulot", "bureau", "taf", "work", "office", "reunion", "meeting", "lundi"],
  absurde: ["absurde", "wtf", "nonsense", "n importe quoi", "random"],
  calme: ["calme", "tranquille", "zen", "serein", "chill", "fine", "tout va bien", "everything is fine"],
  victoire: ["victoire", "gagne", "win", "winning", "success", "champion", "yes"],
  echec: ["echec", "rate", "loupe", "fail", "lose", "perdu", "defaite"],
  argent: ["argent", "fric", "thune", "money", "riche", "rich", "cash"],
  manger: ["mange", "manger", "bouffe", "food", "eat", "eating", "repas"],
  television: ["tele", "tv", "emission", "plateau", "journal", "show", "reality"],
  film: ["film", "cinema", "movie", "scene culte"],
  serie: ["serie", "episode", "saison", "series", "sitcom"],
  jeu_video: ["jeu video", "gaming", "gamer", "video game", "jeu"],
  enfant: ["enfant", "gamin", "bebe", "kid", "baby", "child", "petit"],
  vieux: ["vieux", "vieille", "papy", "mamie", "old", "grandpa", "grandma", "boomer"],
  sport: ["sport", "foot", "football", "match", "but", "goal", "soccer"],
  musique: ["chanson", "chante", "chanter", "musique", "song", "sing", "singing"],
  politique: ["politique", "president", "ministre", "debat", "politician", "debate"],
};

const conceptIndex: Map<string, string[]> = (() => {
  const m = new Map<string, string[]>();
  for (const [key, words] of Object.entries(CONCEPTS)) {
    for (const w of words) {
      const n = normalize(w);
      m.set(n, [...(m.get(n) ?? []), key]);
    }
  }
  return m;
})();

/** Concepts détectés dans un texte (mots simples et expressions de 2 à 3 mots). */
export function detectConcepts(s: string): string[] {
  const words = normalize(s).split(" ").filter(Boolean);
  const found = new Set<string>();
  for (let n = 3; n >= 1; n--) {
    for (let i = 0; i + n <= words.length; i++) {
      const gram = words.slice(i, i + n).join(" ");
      for (const k of conceptIndex.get(gram) ?? []) found.add(k);
    }
  }
  return [...found];
}

export function expandConcepts(concepts: string[]): string[] {
  const out = new Set<string>();
  for (const c of concepts) for (const w of CONCEPTS[c] ?? []) out.add(normalize(w));
  return [...out];
}

export type MediaHint = "image" | "gif" | "video" | undefined;

export interface ParsedQuery {
  raw: string;
  normalized: string;
  tokens: string[];
  accentedTokens: string[];
  phonetic: string;
  concepts: string[];
  expansions: string[];
  mediaHint: MediaHint;
  /** vrai si la requête ressemble à une description libre plutôt qu'à un nom */
  descriptive: boolean;
}

/** Analyse une requête : nettoie, détecte les concepts, le format suggéré et le style. */
export function parseQuery(raw: string): ParsedQuery {
  const normalized = normalize(raw).slice(0, 300);
  const tokens = contentTokens(raw);
  const concepts = detectConcepts(raw);
  const n = ` ${normalized} `;
  const mediaHint: MediaHint = / (video|clip|extrait) /.test(n)
    ? "video"
    : / gif /.test(n)
      ? "gif"
      : / (photo|image|capture|screenshot) /.test(n)
        ? "image"
        : undefined;
  const wordCount = normalized.split(" ").filter(Boolean).length;
  const descriptive = wordCount >= 5 || /\b(le mec|la meuf|le gars|le type|celui|celle|quelqu un|la personne|guy who|the one|someone)\b/.test(normalized);
  return {
    raw,
    normalized,
    tokens: tokens.map(lightStem),
    accentedTokens: contentTokensAccented(raw),
    phonetic: tokens.map(phoneticKey).filter(Boolean).join(" "),
    concepts,
    expansions: expandConcepts(concepts),
    mediaHint,
    descriptive,
  };
}

/** Construit une requête tsquery sûre (OR entre les mots), sans syntaxe injectable. */
export function toOrTsquery(words: string[], prefix = true, keepAccents = false): string {
  const clean = (w: string) => (keepAccents ? w.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").trim() : normalize(w));
  const safe = [...new Set(words.flatMap((w) => clean(w).split(/\s+/)))]
    .filter((w) => w.length > 1 && !STOPWORDS.has(stripAccents(w)))
    .map((w) => (keepAccents ? w.replace(/[^\p{L}\p{N}]/gu, "") : w.replace(/[^a-z0-9]/g, "")))
    .filter(Boolean)
    .slice(0, 40);
  return safe.map((w) => (prefix && w.length >= 3 ? `${w}:*` : w)).join(" | ");
}

export function slugify(s: string): string {
  return normalize(s).replace(/\s+/g, "-").slice(0, 80).replace(/-+$/g, "") || "ref";
}
