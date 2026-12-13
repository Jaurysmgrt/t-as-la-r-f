/**
 * Cinquième lot : culture française (télé, sketchs, pubs cultes, chansons, web francophone).
 */
import type { SeedRef } from "./catalog";

type X = Partial<Omit<SeedRef, "slug" | "title" | "description">> & Pick<SeedRef, "era" | "origin" | "categories">;
const r = (slug: string, title: string, description: string, x: X): SeedRef => ({
  media_type: "video", language: "fr", country: "fr", status: "confirmed", ...x, slug, title, description,
});
const tv = (origin: string, y: number | [number, number], more: Partial<X> = {}): X => ({ era: Array.isArray(y) ? y : [y], origin, platform: "Télévision", categories: ["television"], ...more });
const pub = (origin: string, y: number | [number, number], more: Partial<X> = {}): X => ({ era: Array.isArray(y) ? y : [y], origin, platform: "Télévision", categories: ["television"], keyword: ["pub", "slogan"], ...more });
const song = (origin: string, y: number, more: Partial<X> = {}): X => ({ era: [y], origin, categories: ["videos-virales"], keyword: ["chanson", "musique"], ...more });

export const FR_REFS: SeedRef[] = [
  // Télé et sketchs
  r("bref", "Bref.", "Une vie racontée en accéléré, phrases courtes et montage nerveux, conclue par « Bref. ». Le format est copié partout.",
    tv("Bref. (Canal+)", [2011, 2012], { quote: ["Bref."], person: ["Kyan Khojandi"], situation: ["résumer", "raconter vite"] })),
  r("kamoulox", "Kamoulox !", "Un faux jeu télévisé où chacun enchaîne des phrases sans aucun sens jusqu'à ce que l'un crie « Kamoulox ! ».",
    tv("Sketch de Kad et Olivier", [1999, 2002], { status: "estimated", quote: ["Kamoulox !"], person: ["Kad Merad", "Olivier Baroux"], situation: ["absurde", "dialogue sans queue ni tête"] })),
  r("sav-des-emissions", "Le SAV des émissions", "Omar et Fred, dans un faux service après-vente, répondent aux téléspectateurs avec une mauvaise foi totale.",
    tv("Le SAV des émissions (Canal+)", [2005, 2012], { person: ["Omar Sy", "Fred Testot"], situation: ["service client", "mauvaise foi"] })),
  r("chouchou-et-loulou", "Chouchou et Loulou", "Un couple ordinaire se chamaille dans des pastilles courtes, avec ses petits surnoms devenus proverbiaux.",
    tv("Un gars, une fille (France 2)", [1999, 2003], { alias: ["Un gars une fille"], person: ["Jean Dujardin", "Alexandra Lamy"], situation: ["couple", "dispute"] })),
  r("la-sentence-est-irrevocable", "La sentence est irrévocable", "Au conseil de Koh-Lanta, le présentateur annonce l'élimination d'un aventurier, sans appel possible.",
    tv("Koh-Lanta (TF1)", [2001, 2020], { status: "estimated", quote: ["Les aventuriers de la tribu… ont décidé de vous éliminer, et leur sentence est irrévocable"], person: ["Denis Brogniart"], situation: ["éliminer", "décision définitive"] })),
  r("julien-lepers-top", "Top !", "Julien Lepers lance chaque question rapide de « Questions pour un champion » d'un « Top ! » énergique.",
    tv("Questions pour un champion (France 3)", [1988, 2016], { status: "estimated", quote: ["Top !", "Je suis, je suis…"], person: ["Julien Lepers"], situation: ["quiz", "devinette"] })),
  r("louis-de-funes-grimaces", "Les grimaces de Louis de Funès", "Colère, panique, mépris : les mimiques de Louis de Funès servent de réactions pour tout.",
    { era: [1964, 1982], origin: "Films de Louis de Funès", platform: "Cinéma", media_type: "gif", categories: ["films-series", "reactions"], person: ["Louis de Funès"], emotion: ["énervé", "paniqué"], situation: ["exagérer"], sticker: true }),
  r("odile-deray", "Odile Deray, attachée de presse", "Un nom de personnage qui sonne comme une phrase, l'un des nombreux jeux de mots de la comédie des Nuls.",
    { era: [1994], origin: "La Cité de la peur", platform: "Cinéma", categories: ["films-series"], status: "estimated", quote: ["Odile Deray"], work: ["La Cité de la peur"], situation: ["jeu de mots"] }),
  r("biloute", "Biloute", "Le surnom affectueux du Nord, popularisé par le film sur les Ch'tis, que tout le monde s'est mis à répéter.",
    { era: [2008], origin: "Bienvenue chez les Ch'tis", platform: "Cinéma", categories: ["films-series"], quote: ["Biloute", "Hein biloute"], work: ["Bienvenue chez les Ch'tis"], person: ["Dany Boon"], situation: ["surnom", "accent"] }),
  r("le-sloubi", "Le sloubi", "Perceval explique les règles d'un jeu imaginaire et incompréhensible : le sloubi.",
    tv("Kaamelott (M6)", [2005, 2009], { categories: ["films-series", "television"], quote: ["Sloubi un, sloubi deux…"], work: ["Kaamelott"], character: ["Perceval"], situation: ["règles absurdes", "explication confuse"] })),
  r("fous-ta-cagoule", "Fous ta cagoule", "Une parodie de rap de Michael Youn et ses amis sur les vacances au ski, devenue tube de l'hiver.",
    song("Fatal Bazooka", 2006, { quote: ["Fous ta cagoule"], person: ["Michael Youn"], keyword: ["ski", "parodie"] })),
  r("remi-gaillard-n-importe-quoi", "C'est en faisant n'importe quoi…", "Rémi Gaillard filme ses canulars en public et signe chaque vidéo par sa devise : « C'est en faisant n'importe quoi qu'on devient n'importe qui. »",
    { era: [2000, 2012], origin: "Vidéos de Rémi Gaillard", platform: "YouTube", categories: ["videos-virales"], quote: ["C'est en faisant n'importe quoi qu'on devient n'importe qui"], person: ["Rémi Gaillard"], situation: ["canular", "farce"] }),
  r("issou-risitas", "Risitas (Issou)", "Un homme rit aux éclats en racontant une anecdote dans une émission espagnole. Les forums français en font une icône sous-titrée à toutes les sauces.",
    { era: [2006, 2016], origin: "Interview télévisée espagnole, reprise sur Jeuxvideo.com", media_type: "gif", language: "multi", country: "es", categories: ["internet-historique", "reactions"], alias: ["Issou", "El Risitas"], emotion: ["hilare"], situation: ["fou rire"], sticker: true }),

  // Politique (répliques devenues proverbiales)
  r("chirac-une-sans-faire-bouger-l-autre", "« Ça m'en touche une sans faire bouger l'autre »", "Une formule familière de Jacques Chirac pour dire qu'une chose le laisse totalement indifférent.",
    { era: [2002], origin: "Propos de Jacques Chirac rapportés", media_type: "text", categories: ["politique"], status: "estimated", person: ["Jacques Chirac"], emotion: ["indifférent"], situation: ["s'en moquer"] }),
  r("casse-toi-pauvre-con", "« Casse-toi, pauvre con »", "Au Salon de l'agriculture, le président Sarkozy répond sèchement à un visiteur qui refuse de lui serrer la main. La phrase fait le tour du pays.",
    { era: [2008], origin: "Salon de l'agriculture", categories: ["politique"], quote: ["Casse-toi, pauvre con"], person: ["Nicolas Sarkozy"], situation: ["répartie", "s'emporter"] }),
  r("bravitude", "La bravitude", "Un néologisme lancé sur la Grande Muraille de Chine pendant la présidentielle, moqué puis adopté comme mot à part entière.",
    { era: [2007], origin: "Déplacement de Ségolène Royal en Chine", media_type: "text", categories: ["politique"], quote: ["bravitude"], person: ["Ségolène Royal"], situation: ["néologisme", "mot inventé"] }),
  r("make-our-planet-great-again", "Make our planet great again", "En réponse au retrait américain de l'accord de Paris, Emmanuel Macron détourne le slogan de Donald Trump dans une vidéo en anglais.",
    { era: [2017], origin: "Allocution d'Emmanuel Macron", categories: ["politique"], language: "multi", quote: ["Make our planet great again"], person: ["Emmanuel Macron"], situation: ["détourner un slogan"] }),

  // Chansons et danses
  r("les-sardines", "Les Sardines", "Le tube de fin de soirée de Patrick Sébastien, où toute la salle se serre comme des sardines.",
    song("Chanson de Patrick Sébastien", 2001, { status: "estimated", quote: ["Ah ! Qu'est-ce qu'on est serré, au fond de cette boîte"], person: ["Patrick Sébastien"], keyword: ["fête", "mariage"] })),
  r("danse-des-canards", "La Danse des canards", "La danse de mariage par excellence : on imite le bec, les ailes et la queue d'un canard.",
    song("Chanson de J.J. Lionel", 1980, { quote: ["C'est la danse des canards"], keyword: ["danse", "mariage", "canard"] })),
  r("macarena", "Macarena", "La chorégraphie mains-hanches-tête apprise par la planète entière.",
    song("Chanson de Los del Río", 1996, { language: "multi", country: "es", keyword: ["danse", "été"] })),
  r("hey-oh-tragedie", "Hey Oh", "Le tube du duo Tragédie, chanté par toute une génération de cours de récré.",
    song("Chanson de Tragédie", 2003, { quote: ["Hey oh, hey oh"], keyword: ["R'n'B"] })),
  r("alors-on-danse", "Alors on danse", "Le premier tube de Stromae, sur un refrain désabusé qui pousse malgré tout à danser.",
    song("Chanson de Stromae", 2009, { country: "be", quote: ["Alors on danse"], person: ["Stromae"] })),
  r("djadja", "Djadja", "Le tube d'Aya Nakamura, dont les paroles en argot intriguent et se retrouvent partout.",
    song("Chanson d'Aya Nakamura", 2018, { quote: ["Oh Djadja, y a pas moyen Djadja"], person: ["Aya Nakamura"] })),
  r("basique-orelsan", "Basique", "Orelsan aligne des vérités simples sur un beat minimaliste : c'est basique, simple.",
    song("Chanson d'Orelsan", 2017, { quote: ["C'est basique, simple"], person: ["Orelsan"] })),
  r("reseaux-niska", "Réseaux", "Le tube de Niska et sa danse du « charo », imitée partout.",
    song("Chanson de Niska", 2017, { person: ["Niska"], keyword: ["danse", "charo"] })),
  r("wesh-alors", "Wesh alors", "Le refrain de Jul repris comme salut ou réaction de surprise.",
    song("Chanson de Jul", 2015, { status: "estimated", quote: ["Wesh alors"], person: ["Jul"], situation: ["saluer", "surprise"] })),

  // Pubs et jingles cultes
  r("haribo-c-est-beau-la-vie", "Haribo, c'est beau la vie", "Le slogan chanté que tout le monde complète : « pour les grands et les petits ».",
    pub("Publicité Haribo", [1990, 2020], { status: "estimated", quote: ["Haribo, c'est beau la vie, pour les grands et les petits"], keyword: ["bonbons", "pub"] })),
  r("orangina-secouez-moi", "Secouez-moi, secouez-moi !", "La boisson à la pulpe qu'il faut secouer avant de boire, et la chanson qui va avec.",
    pub("Publicité Orangina", [1980, 1995], { status: "estimated", quote: ["Secouez-moi, secouez-moi"], keyword: ["boisson", "pub"] })),
  r("mma-zero-tracas", "Zéro tracas, zéro blabla", "Le slogan de l'assureur MMA, décliné dans des pubs à la chute absurde.",
    pub("Publicité MMA", [2005, 2015], { status: "estimated", quote: ["Zéro tracas, zéro blabla, MMA"], keyword: ["assurance", "pub"] })),
  r("carglass-repare", "Carglass répare, Carglass remplace", "Le jingle chanté que personne n'arrive à se sortir de la tête.",
    pub("Publicité Carglass", [2005, 2020], { status: "estimated", quote: ["Carglass répare, Carglass remplace"], keyword: ["pare-brise", "jingle"] })),
  r("lapeyre-y-en-a-pas-deux", "Lapeyre, y'en a pas deux", "Le slogan d'une enseigne de bricolage devenu expression pour dire qu'une chose est unique.",
    pub("Publicité Lapeyre", [1990, 2005], { status: "estimated", quote: ["Lapeyre, y'en a pas deux"], keyword: ["maison", "pub"] })),
  r("jingle-sncf", "Le jingle SNCF", "Les quatre notes qui précèdent chaque annonce en gare, reconnaissables entre mille.",
    { era: [2005], origin: "Identité sonore de la SNCF", media_type: "video", categories: ["internet-historique"], quote: ["Ta-da-la-dam"], keyword: ["train", "gare", "annonce"] }),
  r("darty-contrat-de-confiance", "Le contrat de confiance", "La promesse de service de Darty, citée pour tout engagement un peu solennel.",
    pub("Publicité Darty", [1973, 2010], { status: "estimated", quote: ["Le contrat de confiance"], keyword: ["électroménager", "pub"] })),
  r("mcdo-venez-comme-vous-etes", "Venez comme vous êtes", "Le slogan de McDonald's France, repris dans des pubs aux personnages très variés.",
    pub("Publicité McDonald's France", [2006, 2020], { status: "estimated", quote: ["Venez comme vous êtes"], keyword: ["fast-food", "pub"] })),
];
