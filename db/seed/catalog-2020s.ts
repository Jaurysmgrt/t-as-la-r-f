/**
 * Troisième lot : références nées ou devenues virales entre 2020 et 2026.
 * Textes rédigés pour le projet. « estimated » quand l'origine exacte reste floue.
 * Les sujets politiques clivants, les scandales visant des particuliers et les contenus sensibles sont écartés.
 */
import type { SeedRef } from "./catalog";

export const RECENT_REFS: SeedRef[] = [
  // ───── 2020 ─────
  {
    slug: "ocean-spray-dreams", title: "Le skateur au jus de cranberry",
    description: "Un homme file en skate sur la route, bouteille de jus de cranberry à la main, en chantant « Dreams » de Fleetwood Mac. L'image même de la sérénité.",
    media_type: "video", language: "en", country: "us", era: [2020], origin: "TikTok de Nathan Apodaca", platform: "TikTok", status: "confirmed",
    categories: ["videos-virales"], alias: ["Ocean Spray", "Dreams Fleetwood Mac"], person: ["Nathan Apodaca"],
    emotion: ["serein", "détendu"], situation: ["profiter du moment", "vibe"], keyword: ["skate", "cranberry", "jus"],
  },
  {
    slug: "doja-cat-say-so", title: "La danse de « Say So »",
    description: "Une chorégraphie courte inventée sur TikTok pour le titre de Doja Cat, reprise par des millions de personnes pendant le premier confinement.",
    media_type: "video", language: "en", country: "us", era: [2019, 2020], origin: "TikTok", platform: "TikTok", status: "confirmed",
    categories: ["videos-virales"], person: ["Doja Cat"], keyword: ["danse", "confinement", "chorégraphie"],
  },

  // ───── 2021 ─────
  {
    slug: "wellerman-sea-shanty", title: "Wellerman, la chanson de marin",
    description: "Un postier écossais chante un chant de baleiniers sur TikTok. D'autres ajoutent basse, violon et chœurs en duo, et la vague des sea shanties emporte tout début 2021.",
    media_type: "video", language: "en", country: "gb", era: [2020, 2021], origin: "TikTok de Nathan Evans", platform: "TikTok", status: "confirmed",
    categories: ["videos-virales"], alias: ["sea shanty", "chant de marin"], quote: ["Soon may the Wellerman come"], person: ["Nathan Evans"],
    keyword: ["chanson", "marin", "duo"],
  },
  {
    slug: "im-not-a-cat", title: "« I'm not a cat »",
    description: "Lors d'une audience en visio, un avocat texan reste coincé derrière un filtre de chaton et jure au juge qu'il n'est pas un chat.",
    media_type: "video", language: "en", country: "us", era: [2021], origin: "Audience judiciaire sur Zoom", platform: "YouTube", status: "confirmed",
    categories: ["videos-virales", "animaux"], alias: ["avocat chat", "Zoom cat lawyer"], quote: ["I'm here live, I'm not a cat"],
    emotion: ["gêné"], situation: ["visio", "filtre", "bug"], keyword: ["Zoom", "télétravail"],
  },
  {
    slug: "ever-given", title: "Le porte-conteneurs coincé dans le canal de Suez",
    description: "Un géant des mers se met en travers du canal de Suez pendant six jours, face à une minuscule pelleteuse. Symbole de tout problème trop gros pour nos moyens.",
    media_type: "image", language: "multi", country: "eg", era: [2021], origin: "Blocage du canal de Suez", status: "confirmed",
    categories: ["internet-historique"], alias: ["Ever Given", "bateau Suez", "pelleteuse"], situation: ["problème énorme", "petits moyens", "bloqué"],
  },
  {
    slug: "bing-chilling", title: "Bing chilling",
    description: "John Cena annonce un film en mandarin, glace à la main. Sa prononciation de « glace » (bīngqílín) devient un refrain d'Internet.",
    media_type: "video", language: "multi", country: "us", era: [2021], origin: "Vidéo promotionnelle de John Cena", status: "confirmed",
    categories: ["videos-virales"], quote: ["Bing chilling"], person: ["John Cena"], keyword: ["glace", "chinois"], misspelling: ["bing chiling"],
  },
  {
    slug: "emotional-damage", title: "Emotional damage!",
    description: "Dans des sketchs sur les parents asiatiques exigeants, Steven He clôt chaque pique par un cri : « Emotional damage! »",
    media_type: "video", language: "en", country: "gb", era: [2021], origin: "Sketchs YouTube de Steven He", platform: "YouTube", status: "confirmed",
    categories: ["videos-virales", "reactions"], quote: ["Emotional damage!"], person: ["Steven He"], situation: ["pique", "vanne blessante"], sticker: true,
  },
  {
    slug: "mr-incredible-uncanny", title: "Mr. Indestructible de plus en plus inquiétant",
    description: "Une suite d'images de Mr. Indestructible qui devient de plus en plus sombre et déformé à mesure qu'une situation empire.",
    media_type: "image", language: "multi", country: "us", era: [2021], origin: "Détournement des Indestructibles", status: "confirmed",
    categories: ["bd-dessins"], alias: ["Mr Incredible becoming uncanny", "Mr Incredible becoming canny"], work: ["Les Indestructibles"],
    situation: ["de pire en pire", "échelle"], emotion: ["horrifié"],
  },
  {
    slug: "gigachad", title: "Gigachad",
    description: "Un visage d'homme à la mâchoire sculpturale, en noir et blanc, incarne la confiance absolue et l'homme « parfait ».",
    media_type: "image", language: "multi", era: [2017, 2021], origin: "Photos d'un modèle partagées sur les forums", status: "estimated",
    categories: ["internet-historique", "reactions"], alias: ["Giga chad"], emotion: ["confiant"], situation: ["assumer", "être au-dessus"],
  },

  // ───── 2022 ─────
  {
    slug: "will-smith-slap", title: "La gifle des Oscars",
    description: "Will Smith monte sur scène et gifle Chris Rock en pleine cérémonie, puis lui crie de laisser le nom de sa femme hors de sa bouche.",
    media_type: "video", language: "en", country: "us", era: [2022], origin: "Cérémonie des Oscars", platform: "Télévision", status: "confirmed",
    categories: ["television", "reactions"], alias: ["Will Smith slap", "gifle Will Smith"], quote: ["Keep my wife's name out your mouth"], person: ["Will Smith", "Chris Rock"],
    situation: ["réagir violemment", "défendre quelqu'un"], emotion: ["énervé"],
  },
  {
    slug: "its-corn", title: "It's corn!",
    description: "Interrogé dans la rue, un petit garçon déclare son amour pour le maïs avec une ferveur absolue. L'interview devient une chanson.",
    media_type: "video", language: "en", country: "us", era: [2022], origin: "Recess Therapy", platform: "YouTube", status: "confirmed",
    categories: ["videos-virales"], quote: ["It's corn! A big lump with knobs", "It has the juice"], emotion: ["enthousiaste"], situation: ["adorer quelque chose"], keyword: ["maïs"],
  },
  {
    slug: "morbin-time", title: "It's Morbin' Time",
    description: "Le film Morbius est tourné en dérision par une réplique inventée, au point de ressortir en salles… et de faire de nouveau un flop.",
    media_type: "text", language: "en", country: "us", era: [2022], origin: "Twitter et Reddit", status: "confirmed",
    categories: ["films-series"], quote: ["It's Morbin' time"], work: ["Morbius"], situation: ["film raté", "ironie"],
  },
  {
    slug: "gentleminions", title: "Les Gentleminions",
    description: "Des groupes d'ados en costume-cravate vont voir le film des Minions en levant les doigts façon Gru. Certains cinémas finissent par les refuser.",
    media_type: "video", language: "multi", era: [2022], origin: "TikTok", platform: "TikTok", status: "confirmed",
    categories: ["videos-virales", "films-series"], work: ["Les Minions 2"], situation: ["sortie au cinéma", "costume"], keyword: ["Minions", "Gru"],
  },
  {
    slug: "wednesday-dance", title: "La danse de Mercredi",
    description: "Mercredi Addams danse au bal du lycée avec des gestes saccadés et un visage impassible. Des millions de reprises sur TikTok.",
    media_type: "video", language: "en", country: "us", era: [2022], origin: "Mercredi (Netflix)", platform: "Netflix", status: "confirmed",
    categories: ["films-series", "videos-virales"], work: ["Mercredi", "Wednesday"], character: ["Mercredi Addams"], person: ["Jenna Ortega"], keyword: ["danse"],
  },
  {
    slug: "sigma-bateman", title: "Le « sigma » de Patrick Bateman",
    description: "Patrick Bateman d'American Psycho, regard vide et routine millimétrée, devient l'icône ironique du « sigma male » solitaire.",
    media_type: "video", language: "en", country: "us", era: [2000, 2022], origin: "American Psycho", platform: "Cinéma", status: "estimated",
    categories: ["films-series", "reactions"], alias: ["sigma male", "sigma face"], work: ["American Psycho"], character: ["Patrick Bateman"], situation: ["se la jouer solo", "routine"],
  },
  {
    slug: "elmo-water-bottle", title: "Elmo et la bouteille en plastique",
    description: "Elmo chante qu'il construit avec une bouteille en plastique et un rouleau d'essuie-tout faute de cubes. Le son devient un tube TikTok.",
    media_type: "video", language: "en", country: "us", era: [2020, 2022], origin: "1, rue Sésame", platform: "Télévision", status: "confirmed",
    categories: ["videos-virales", "television"], quote: ["Plastic water bottle and a paper towel roll"], work: ["1, rue Sésame"], character: ["Elmo"], situation: ["se débrouiller", "système D"],
  },
  {
    slug: "only-in-ohio", title: "Only in Ohio",
    description: "L'Ohio devient sur TikTok le lieu imaginaire où se passent les choses les plus absurdes et inquiétantes.",
    media_type: "text", language: "en", country: "us", era: [2022], origin: "TikTok", platform: "TikTok", status: "estimated",
    categories: ["videos-virales"], quote: ["Only in Ohio", "Can't even … in Ohio"], situation: ["absurde", "bizarre"], keyword: ["ado"],
  },

  // ───── 2023 ─────
  {
    slug: "barbenheimer", title: "Barbenheimer",
    description: "Barbie et Oppenheimer sortent le même jour. Internet en fait un double programme : rose pastel puis bombe atomique.",
    media_type: "image", language: "multi", country: "us", era: [2023], origin: "Sortie simultanée au cinéma", platform: "Cinéma", status: "confirmed",
    categories: ["films-series"], work: ["Barbie", "Oppenheimer"], situation: ["contraste", "double programme"],
  },
  {
    slug: "girl-dinner", title: "Girl dinner",
    description: "Un repas fait de restes posés sur une planche, fromage, olives, pain, présenté fièrement comme un « dîner de fille ».",
    media_type: "video", language: "en", country: "us", era: [2023], origin: "TikTok", platform: "TikTok", status: "confirmed",
    categories: ["videos-virales"], situation: ["repas improvisé", "flemme de cuisiner"], keyword: ["apéro", "planche"],
  },
  {
    slug: "rizz", title: "Le rizz",
    description: "Contraction de « charisme », le mot désigne le talent de séduction. Élu mot de l'année 2023 par le dictionnaire d'Oxford.",
    media_type: "text", language: "en", era: [2022, 2023], origin: "Stream de Kai Cenat et TikTok", status: "confirmed",
    categories: ["videos-virales"], alias: ["rizzler", "W rizz", "no rizz"], situation: ["draguer", "charme"], keyword: ["ado", "argot"],
  },
  {
    slug: "npc-ice-cream-so-good", title: "Ice cream so good (NPC)",
    description: "Une streameuse imite un personnage non joueur de jeu vidéo et répète des phrases mécaniques à chaque cadeau reçu en live.",
    media_type: "video", language: "en", era: [2023], origin: "Lives TikTok", platform: "TikTok", status: "confirmed",
    categories: ["videos-virales"], alias: ["NPC streaming"], quote: ["Ice cream so good", "Gang gang"], situation: ["répéter", "robot"],
  },
  {
    slug: "smurf-cat", title: "Smurf Cat",
    description: "Une créature bleue mi-chat mi-schtroumpf marche dans une forêt sur une musique planante : « We live, we love, we lie ».",
    media_type: "video", language: "en", era: [2023], origin: "TikTok", platform: "TikTok", status: "confirmed",
    categories: ["animaux", "bd-dessins"], alias: ["Шайлушай", "We live we love we lie"], quote: ["We live, we love, we lie"], keyword: ["bleu", "champignon"],
  },
  {
    slug: "huh-cat", title: "Huh Cat",
    description: "Un chat aux yeux écarquillés lâche un « Huh? » stupéfait. Réaction parfaite à une phrase incompréhensible.",
    media_type: "video", language: "multi", era: [2023], origin: "Vidéo de chat sur TikTok", platform: "TikTok", status: "estimated",
    categories: ["animaux", "reactions"], quote: ["Huh?"], emotion: ["confus", "perdu"], situation: ["ne pas comprendre"], sticker: true,
  },
  {
    slug: "banana-cat", title: "Banana Cat",
    description: "Un chat déguisé en banane pleure à chaudes larmes. Repris pour toutes les déceptions du quotidien.",
    media_type: "video", language: "multi", era: [2023], origin: "TikTok", platform: "TikTok", status: "estimated",
    categories: ["animaux", "reactions"], alias: ["crying banana cat"], emotion: ["triste"], situation: ["déception"], sticker: true,
  },
  {
    slug: "chipi-chipi-chapa-chapa", title: "Chipi chipi chapa chapa",
    description: "Un chat sautille joyeusement sur un refrain entêtant. La vidéo devient la bande-son de toutes les petites victoires.",
    media_type: "video", language: "multi", era: [2023], origin: "TikTok", platform: "TikTok", status: "estimated",
    categories: ["animaux"], alias: ["chipi chipi cat", "dubi dubi daba"], quote: ["Chipi chipi chapa chapa dubi dubi daba daba"], emotion: ["joyeux"], situation: ["célébrer"],
  },
  {
    slug: "sad-hamster", title: "Le hamster triste",
    description: "Un hamster aux grands yeux humides fixe l'objectif sur un violon mélancolique. Pour dramatiser un petit chagrin.",
    media_type: "video", language: "multi", era: [2023], origin: "TikTok", platform: "TikTok", status: "estimated",
    categories: ["animaux", "reactions"], emotion: ["triste", "mélancolique"], situation: ["chagrin", "nostalgie"], sticker: true,
  },
  {
    slug: "nah-id-win", title: "Nah, I'd win",
    description: "Interrogé sur ses chances contre un ennemi redoutable, le sorcier Gojo répond simplement qu'il gagnerait. Pour une confiance démesurée.",
    media_type: "image", language: "multi", country: "jp", era: [2023], origin: "Jujutsu Kaisen (manga)", status: "confirmed",
    categories: ["bd-dessins"], quote: ["Nah, I'd win", "Stand proud, you're strong"], work: ["Jujutsu Kaisen"], character: ["Satoru Gojo"], emotion: ["confiant"], situation: ["se surestimer"],
  },
  {
    slug: "angela-bassett-did-the-thing", title: "Angela Bassett did the thing",
    description: "Une phrase ironique pour féliciter quelqu'un, avec une photo d'Angela Bassett en tenue de gala.",
    media_type: "image", language: "en", country: "us", era: [2023], origin: "TikTok", platform: "TikTok", status: "estimated",
    categories: ["reactions"], quote: ["Angela Bassett did the thing"], person: ["Angela Bassett"], situation: ["féliciter", "ironie"],
  },

  // ───── 2024 ─────
  {
    slug: "pedro-raccoon", title: "Le raton laveur Pedro",
    description: "Un raton laveur tourne sur lui-même sur le refrain « Pedro, Pedro, Pedro ». La boucle inonde TikTok.",
    media_type: "video", language: "multi", era: [2024], origin: "TikTok", platform: "TikTok", status: "confirmed",
    categories: ["animaux"], alias: ["Pedro pedro pedro"], quote: ["Pedro, Pedro, Pedro"], keyword: ["raton laveur", "danse"],
  },
  {
    slug: "brat-summer", title: "Brat summer",
    description: "La pochette vert fluo de l'album de Charli XCX lance un été « brat » : désinvolte, fêtard et un peu désordonné.",
    media_type: "image", language: "en", country: "gb", era: [2024], origin: "Album « Brat » de Charli XCX", status: "confirmed",
    categories: ["internet-historique"], person: ["Charli XCX"], keyword: ["vert", "été", "musique"], situation: ["assumer le chaos"],
  },
  {
    slug: "pesto-penguin", title: "Pesto le bébé manchot",
    description: "Un poussin de manchot royal d'un aquarium australien devient célèbre parce qu'il est plus gros que ses parents.",
    media_type: "video", language: "multi", country: "au", era: [2024], origin: "Sea Life Melbourne", status: "confirmed",
    categories: ["animaux"], keyword: ["manchot", "pingouin", "bébé"], situation: ["gros bébé"],
  },
  {
    slug: "yusuf-dikec", title: "Le tireur turc des JO",
    description: "Aux JO de Paris, le tireur Yusuf Dikeç décroche l'argent sans équipement spécial, une main dans la poche, l'air parfaitement détendu.",
    media_type: "image", language: "multi", country: "fr", era: [2024], origin: "Jeux olympiques de Paris 2024", platform: "Télévision", status: "confirmed",
    categories: ["sport", "reactions"], alias: ["Turkish shooter", "tireur turc"], person: ["Yusuf Dikeç"], emotion: ["détendu", "confiant"], situation: ["réussir sans effort", "nonchalance"],
  },
  {
    slug: "apt-rose", title: "APT.",
    description: "Le duo de Rosé et Bruno Mars, inspiré d'un jeu à boire coréen, et son refrain « Apateu, apateu » que tout le monde répète.",
    media_type: "video", language: "multi", country: "kr", era: [2024], origin: "Single de Rosé et Bruno Mars", platform: "YouTube", status: "confirmed",
    categories: ["videos-virales"], quote: ["Apateu, apateu"], person: ["Rosé", "Bruno Mars"], keyword: ["k-pop", "chanson"],
  },
  {
    slug: "mewing", title: "Le mewing",
    description: "Une technique censée affiner la mâchoire en plaquant la langue au palais, devenue un geste moqueur chez les ados : un doigt sur la mâchoire pour ne pas répondre.",
    media_type: "video", language: "multi", era: [2023, 2024], origin: "TikTok", platform: "TikTok", status: "confirmed",
    categories: ["videos-virales"], alias: ["mog", "looksmaxxing"], situation: ["refuser de parler", "se la raconter"], keyword: ["ado", "mâchoire"],
  },
  {
    slug: "aura", title: "L'aura (+1000 aura)",
    description: "Les ados attribuent des points d'« aura » selon le style ou la gêne : un exploit rapporte des points, une honte en fait perdre.",
    media_type: "text", language: "multi", era: [2024], origin: "TikTok", platform: "TikTok", status: "confirmed",
    categories: ["videos-virales"], alias: ["+1000 aura", "aura farming", "moins aura"], situation: ["classe", "honte"], keyword: ["ado", "argot"],
  },
  {
    slug: "low-taper-fade", title: "Imagine if Ninja got a low taper fade",
    description: "Une phrase absurde sur la coupe de cheveux du streamer Ninja, suivie de « the meme is still massive », répétée jusqu'à l'épuisement.",
    media_type: "text", language: "en", country: "us", era: [2024], origin: "Stream et TikTok", status: "confirmed",
    categories: ["videos-virales"], quote: ["Imagine if Ninja got a low taper fade", "The meme is still massive"], person: ["Ninja"], keyword: ["coiffure"],
  },
  {
    slug: "lebron-sunshine", title: "LeBron, you are my sunshine",
    description: "Des montages pleins de tendresse exagérée chantent « You are my sunshine » à LeBron James.",
    media_type: "video", language: "en", country: "us", era: [2024], origin: "TikTok", platform: "TikTok", status: "confirmed",
    categories: ["sport", "videos-virales"], quote: ["LeBron, you are my sunshine"], person: ["LeBron James"], keyword: ["basket", "NBA"],
  },
  {
    slug: "inoxtag-kaizen", title: "Kaizen d'Inoxtag",
    description: "Le youtubeur Inoxtag se prépare un an et gravit l'Everest. Son documentaire bat des records d'audience en salles et en ligne.",
    media_type: "video", language: "fr", country: "fr", era: [2024], origin: "Documentaire « Kaizen » d'Inoxtag", platform: "YouTube", status: "confirmed",
    categories: ["videos-virales"], work: ["Kaizen"], person: ["Inoxtag"], situation: ["dépassement de soi", "défi"], keyword: ["Everest", "montagne"],
  },

  // ───── 2025 ─────
  {
    slug: "cooked-dog", title: "Le chien cuit",
    description: "Un vieux labrador au poil gris plisse les yeux au coucher du soleil. Pour quelqu'un qui se prépare à un moment pénible.",
    media_type: "image", language: "en", era: [2025], origin: "TikTok", platform: "TikTok", status: "confirmed",
    categories: ["animaux", "reactions"], alias: ["Cooked dog", "we're cooked"], emotion: ["résigné"], situation: ["être foutu", "se préparer au pire"],
  },
  {
    slug: "six-seven", title: "6-7",
    description: "Deux chiffres lancés sans raison, accompagnés d'un geste des mains en balance. Le cri de ralliement des collégiens, au désespoir des profs.",
    media_type: "text", language: "multi", era: [2025], origin: "TikTok", platform: "TikTok", status: "confirmed",
    categories: ["videos-virales"], alias: ["six seven", "67", "6 7"], keyword: ["ado", "collège", "geste"], situation: ["nonsense"],
  },
  {
    slug: "tralalero-tralala", title: "Tralalero Tralala",
    description: "Un requin en baskets généré par IA, accompagné d'une voix récitant un faux poème italien. Le premier personnage du « brainrot italien ».",
    media_type: "video", language: "multi", era: [2025], origin: "TikTok (brainrot italien)", platform: "TikTok", status: "confirmed",
    categories: ["videos-virales", "bd-dessins"], alias: ["Italian brainrot", "brainrot italien"], keyword: ["requin", "IA", "baskets"],
  },
  {
    slug: "tung-tung-tung-sahur", title: "Tung Tung Tung Sahur",
    description: "Un personnage en bois armé d'une batte, tiré du brainrot italien, au nom calqué sur le tambour qui réveille avant le repas du ramadan.",
    media_type: "video", language: "multi", era: [2025], origin: "TikTok (brainrot italien)", platform: "TikTok", status: "confirmed",
    categories: ["videos-virales", "bd-dessins"], alias: ["Italian brainrot"], quote: ["Tung tung tung sahur"], keyword: ["IA", "bois", "batte"],
  },
  {
    slug: "ballerina-cappuccina", title: "Ballerina Cappuccina",
    description: "Une danseuse classique à tête de tasse de cappuccino, autre star du brainrot italien.",
    media_type: "video", language: "multi", era: [2025], origin: "TikTok (brainrot italien)", platform: "TikTok", status: "estimated",
    categories: ["videos-virales", "bd-dessins"], alias: ["Italian brainrot", "Bombardiro Crocodilo"], keyword: ["IA", "danse", "café"],
  },
  {
    slug: "le-poisson-steve", title: "Le Poisson Steve",
    description: "Un poisson orange qui danse sur une chanson française entêtante. Repris en dessins et remix dans le monde entier.",
    media_type: "video", language: "fr", country: "fr", era: [2025], origin: "Chanson de Tomo animée par Vigz", status: "confirmed",
    categories: ["videos-virales", "bd-dessins"], alias: ["Poisson Steve", "Steve le poisson"], quote: ["Le poisson Steve"], keyword: ["poisson", "chanson"],
  },
  {
    slug: "kendrick-super-bowl-smirk", title: "Le sourire de Kendrick Lamar",
    description: "Pendant son show de la mi-temps du Super Bowl, Kendrick Lamar fixe la caméra avec un petit sourire en coin devenu légendaire.",
    media_type: "image", language: "en", country: "us", era: [2025], origin: "Mi-temps du Super Bowl LIX", platform: "Télévision", status: "confirmed",
    categories: ["reactions", "sport"], quote: ["If I send you this, it means…"], person: ["Kendrick Lamar"], emotion: ["narquois"], situation: ["sous-entendu"], sticker: true,
  },
  {
    slug: "beyonce-shocked-grammys", title: "Beyoncé choquée aux Grammys",
    description: "Beyoncé, bouche grande ouverte, découvre qu'elle remporte le Grammy du meilleur album country.",
    media_type: "image", language: "en", country: "us", era: [2025], origin: "Cérémonie des Grammy Awards", platform: "Télévision", status: "confirmed",
    categories: ["reactions", "television"], person: ["Beyoncé"], emotion: ["choqué", "surpris"], situation: ["bonne nouvelle inattendue"], sticker: true,
  },
  {
    slug: "saratoga-morning-routine", title: "La routine du matin à l'eau Saratoga",
    description: "Un influenceur fitness enchaîne une routine matinale absurde : réveil avant l'aube, visage dans l'eau glacée, eau en bouteille de luxe.",
    media_type: "video", language: "en", country: "us", era: [2025], origin: "Vidéo d'Ashton Hall", platform: "Instagram", status: "confirmed",
    categories: ["videos-virales"], alias: ["Ashton Hall", "morning routine"], situation: ["routine extrême", "productivité absurde"], keyword: ["banane", "eau"],
  },
  {
    slug: "100-men-vs-gorilla", title: "100 hommes contre un gorille",
    description: "Un débat absurde enflamme Internet : 100 hommes sans arme peuvent-ils battre un gorille ? Tout le monde a son plan.",
    media_type: "text", language: "multi", era: [2025], origin: "Réseaux sociaux", status: "confirmed",
    categories: ["videos-virales", "animaux"], situation: ["débat absurde", "stratégie"], keyword: ["gorille"],
  },
  {
    slug: "jet2-holiday", title: "Nothing beats a Jet2 holiday",
    description: "Le jingle joyeux d'une compagnie aérienne britannique sert à commenter des vacances qui tournent au désastre.",
    media_type: "video", language: "en", country: "gb", era: [2025], origin: "Publicité Jet2", platform: "TikTok", status: "confirmed",
    categories: ["videos-virales"], quote: ["Nothing beats a Jet2 holiday", "And right now you can save 50 pounds per person"], situation: ["vacances ratées", "chaos"],
  },
  {
    slug: "ibiza-final-boss", title: "Le final boss d'Ibiza",
    description: "Un homme en gilet noir et chaîne en or danse en boîte à Ibiza avec une assurance absolue.",
    media_type: "video", language: "multi", country: "es", era: [2025], origin: "Vidéo de boîte de nuit", platform: "TikTok", status: "confirmed",
    categories: ["videos-virales"], emotion: ["confiant"], situation: ["danser", "boss de fin"], keyword: ["Ibiza", "fête"],
  },
  {
    slug: "holy-airball", title: "Holy airball",
    description: "Un montage en trois temps qui se termine par un tir de basket raté loin du panier, pour souligner un énorme faux pas.",
    media_type: "video", language: "en", era: [2025], origin: "TikTok", platform: "TikTok", status: "confirmed",
    categories: ["videos-virales", "sport"], situation: ["faux pas", "raté"], keyword: ["basket"],
  },
  {
    slug: "labubu", title: "Labubu",
    description: "Une petite peluche de monstre aux dents pointues, vendue en boîtes mystère, accrochée à tous les sacs et revendue à prix d'or.",
    media_type: "image", language: "multi", country: "cn", era: [2024, 2025], origin: "Pop Mart", status: "confirmed",
    categories: ["internet-historique"], alias: ["Lafufu"], keyword: ["peluche", "boîte mystère", "porte-clés"], situation: ["mode", "collection"],
  },
  {
    slug: "ghibli-ia", title: "La vague Ghibli par IA",
    description: "Des millions de photos transformées en dessin façon Studio Ghibli grâce à un générateur d'images, au point de saturer les serveurs.",
    media_type: "image", language: "multi", era: [2025], origin: "Générateur d'images de ChatGPT", status: "confirmed",
    categories: ["internet-historique"], alias: ["Ghiblification", "Studio Ghibli IA"], keyword: ["IA", "dessin", "filtre"],
  },
  {
    slug: "aura-farming-pacu-jalur", title: "Aura farming (la course de pirogues)",
    description: "À la proue d'une longue pirogue de course indonésienne, un jeune danseur enchaîne des gestes nonchalants. La vidéo lance la mode de l'« aura farming ».",
    media_type: "video", language: "multi", country: "id", era: [2025], origin: "Course traditionnelle Pacu Jalur", platform: "TikTok", status: "confirmed",
    categories: ["videos-virales", "sport"], alias: ["aura farming", "boat kid"], situation: ["avoir la classe", "nonchalance"], keyword: ["bateau", "danse"],
  },
  {
    slug: "turn-the-lights-off-jon-hamm", title: "Jon Hamm qui danse",
    description: "Jon Hamm danse en boîte, sourire satisfait, sur « Turn the Lights Off ». La séquence devient la bande-son du bonheur tranquille.",
    media_type: "video", language: "en", country: "us", era: [2025], origin: "TikTok", platform: "TikTok", status: "confirmed",
    categories: ["videos-virales", "reactions"], person: ["Jon Hamm"], emotion: ["satisfait"], situation: ["danser", "vivre sa vie"], sticker: true,
  },
  {
    slug: "great-meme-reset", title: "Le grand reset des memes",
    description: "Lassés du brainrot, des internautes décrètent qu'au 1er janvier 2026 les memes repartiront de zéro, avec le retour des classiques des années 2010.",
    media_type: "text", language: "multi", era: [2025, 2026], origin: "TikTok", platform: "TikTok", status: "confirmed",
    categories: ["internet-historique"], alias: ["Great Meme Reset", "2026 is the new 2016"], situation: ["nostalgie", "recommencer"],
  },

  // ───── 2026 ─────
  {
    slug: "macron-for-sure", title: "« For sure » de Macron",
    description: "À Davos, en lunettes d'aviateur, Emmanuel Macron répète « for sure » avec un accent bien français. La séquence fait le tour du monde.",
    media_type: "video", language: "multi", country: "ch", era: [2026], origin: "Forum économique de Davos", status: "confirmed",
    categories: ["politique", "videos-virales"], quote: ["For sure"], person: ["Emmanuel Macron"], situation: ["accent français", "assurance"],
  },
  {
    slug: "365-buttons", title: "365 Buttons",
    description: "Un des premiers gros memes TikTok de 2026, autour d'une phrase sur le fait de ne rien avoir à expliquer : « ça n'a besoin d'avoir du sens que pour moi ».",
    media_type: "video", language: "en", era: [2026], origin: "TikTok", platform: "TikTok", status: "estimated",
    categories: ["videos-virales"], quote: ["It only has to make sense to me"], situation: ["ne pas se justifier", "logique perso"],
  },
  {
    slug: "conformity-gate", title: "Conformity Gate",
    description: "Persuadés qu'un épisode final caché de Stranger Things sortirait le 7 janvier 2026, des fans saturent la plateforme… pour un épisode qui n'existe pas.",
    media_type: "text", language: "multi", country: "us", era: [2026], origin: "Fans de Stranger Things", platform: "Netflix", status: "confirmed",
    categories: ["films-series"], work: ["Stranger Things"], situation: ["théorie de fan", "fausse attente"],
  },
  {
    slug: "punch-the-monkey", title: "Punch, le bébé macaque",
    description: "Un jeune macaque d'un zoo japonais ne lâche plus sa peluche d'orang-outan Ikea. Le duo attendrit le monde entier.",
    media_type: "video", language: "multi", country: "jp", era: [2026], origin: "Zoo d'Ichikawa (Japon)", status: "confirmed",
    categories: ["animaux"], alias: ["Punch the monkey"], keyword: ["singe", "peluche", "Ikea"], emotion: ["attendrissant"],
  },
  {
    slug: "bieberchella", title: "Bieberchella",
    description: "Tête d'affiche à Coachella, Justin Bieber s'installe devant un ordinateur et rejoue ses vieilles vidéos YouTube sur scène.",
    media_type: "video", language: "en", country: "us", era: [2026], origin: "Festival Coachella", status: "confirmed",
    categories: ["videos-virales"], person: ["Justin Bieber"], situation: ["nostalgie", "concert étrange"],
  },
  {
    slug: "kool-aid-pineapples", title: "Les ananas au Kool-Aid",
    description: "Des bâtonnets d'ananas teints de couleurs vives au Kool-Aid, et la réaction extasiée d'un homme qui y goûte, lancent la tendance de l'été.",
    media_type: "video", language: "en", country: "us", era: [2026], origin: "TikTok", platform: "TikTok", status: "confirmed",
    categories: ["videos-virales"], keyword: ["ananas", "fruit", "couleur"], emotion: ["extasié"], situation: ["goûter"],
  },
  {
    slug: "saxophones-getting-louder", title: "Quand les saxophones montent",
    description: "Le thème au saxophone de « Boyz n the Hood » posé sur des scènes où le danger approche : si tu entends les saxophones, c'est déjà trop tard.",
    media_type: "video", language: "en", country: "us", era: [2026], origin: "TikTok", platform: "TikTok", status: "confirmed",
    categories: ["videos-virales", "films-series"], work: ["Boyz n the Hood"], situation: ["danger imminent", "trop tard"], keyword: ["saxophone", "musique"],
  },
  {
    slug: "scooby-doo-creepy-run", title: "Scooby Doo Creepy Run",
    description: "Un vieux jeu Flash de Scooby-Doo redécouvert par un streamer devient soudain un phénomène.",
    media_type: "video", language: "en", era: [2026], origin: "Jeu Flash redécouvert en stream", status: "confirmed",
    categories: ["internet-historique"], work: ["Scooby-Doo"], keyword: ["jeu Flash", "nostalgie", "jeu vidéo"],
  },
  {
    slug: "redneck-baby-sinclair", title: "Baby Sinclair version redneck",
    description: "Une image du bébé dinosaure de la série « Dinosaures » des années 90, relookée en péquenaud, devient un des memes grand public de 2026.",
    media_type: "image", language: "en", country: "us", era: [2026], origin: "Réseaux sociaux", status: "confirmed",
    categories: ["television", "bd-dessins"], work: ["Dinosaures"], character: ["Baby Sinclair"], keyword: ["dinosaure", "bébé"],
  },
  {
    slug: "you-the-birthday", title: "You the birthday",
    description: "Une formule tirée d'un morceau de Hunxho qui intrigue tout le monde, au point de multiplier les vidéos d'explication.",
    media_type: "text", language: "en", country: "us", era: [2025, 2026], origin: "Single « Birthday Girl » de Hunxho", status: "confirmed",
    categories: ["videos-virales"], quote: ["You the birthday"], person: ["Hunxho"], situation: ["compliment", "phrase mystérieuse"],
  },
];
