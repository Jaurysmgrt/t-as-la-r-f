/**
 * Catalogue de départ : métadonnées textuelles seulement (aucun média protégé n'est republié).
 * Les descriptions sont rédigées pour le projet. Les origines bien documentées sont « confirmed »,
 * les autres « estimated ». Les médias s'ajoutent ensuite depuis le studio, avec leurs droits.
 */
export interface SeedRef {
  /** 0 encyclopédique, 1 normal, 2 drôle, 3 pépite (par défaut : 2 pour réactions, stickers, animaux, viral, dessins ; sinon 1) */
  fun?: 0 | 1 | 2 | 3;
  slug: string;
  title: string;
  description: string;
  context?: string;
  media_type: "image" | "gif" | "video" | "text";
  language: "fr" | "en" | "pt" | "ja" | "multi";
  country?: string;
  era: [number, number?];
  origin: string;
  platform?: string;
  status: "confirmed" | "estimated";
  categories: string[];
  alias?: string[];
  quote?: string[];
  misspelling?: string[];
  work?: string[];
  character?: string[];
  emotion?: string[];
  situation?: string[];
  keyword?: string[];
  person?: string[];
  sticker?: boolean;
  /** Lien officiel ou canonique (YouTube, GIPHY, Tenor, Commons…) : lecteur, miniature et crédit, sans copie du média. */
  link?: string;
}

export const CATEGORIES = [
  { slug: "reactions", name: "Réactions", description: "Pour répondre sans écrire un mot." },
  { slug: "films-series", name: "Films & séries", description: "Répliques et scènes devenues des réflexes." },
  { slug: "television", name: "Télévision", description: "Plateaux, débats, émissions et marionnettes." },
  { slug: "internet-historique", name: "Archives du Web", description: "Les ancêtres : forums, premiers YouTube, rage comics." },
  { slug: "animaux", name: "Animaux", description: "Chiens, chats et autres stars malgré elles." },
  { slug: "photos-stock", name: "Photos de banque d'images", description: "Des modèles anonymes devenus célèbres." },
  { slug: "bd-dessins", name: "BD & dessins", description: "Strips, cases et dessins détournés." },
  { slug: "videos-virales", name: "Vidéos virales", description: "Ce que tout le monde s'est envoyé un jour." },
  { slug: "sport", name: "Sport", description: "Les moments de stade devenus réactions." },
  { slug: "politique", name: "Politique & débats", description: "Phrases historiques et passages télé." },
];

export const REFS: SeedRef[] = [
  {
    slug: "c-est-pas-faux", title: "C'est pas faux",
    description: "Perceval répond « C'est pas faux » quand il n'a rien compris mais ne veut pas l'avouer. La formule sert à acquiescer poliment à une explication qui nous dépasse.",
    context: "Running gag de la série Kaamelott d'Alexandre Astier, diffusée sur M6 à partir de 2005.",
    media_type: "video", language: "fr", country: "fr", era: [2005], origin: "Kaamelott (M6)", platform: "Télévision", status: "confirmed",
    categories: ["films-series", "reactions", "television"],
    alias: ["Perceval c'est pas faux"], quote: ["C'est pas faux"], misspelling: ["kamelott", "kamelot", "kaamelot", "cest pas faux"],
    work: ["Kaamelott"], character: ["Perceval"], emotion: ["confus", "perdu"], situation: ["faire semblant de comprendre", "acquiescer"], sticker: true,
  },
  {
    slug: "le-gras-c-est-la-vie", title: "Le gras, c'est la vie",
    description: "Karadoc défend la nourriture riche avec un sérieux absolu. Réplique utilisée pour justifier un repas copieux.",
    media_type: "video", language: "fr", country: "fr", era: [2005, 2009], origin: "Kaamelott (M6)", platform: "Télévision", status: "confirmed",
    categories: ["films-series", "television"], quote: ["Le gras c'est la vie"], misspelling: ["kamelott"],
    work: ["Kaamelott"], character: ["Karadoc"], situation: ["manger", "repas"], keyword: ["nourriture", "bouffe"],
  },
  {
    slug: "on-en-a-gros", title: "On en a gros !",
    description: "Perceval exprime sa frustration avec une formule bancale qui a fini par remplacer « on en a gros sur le cœur ».",
    media_type: "video", language: "fr", country: "fr", era: [2005, 2009], origin: "Kaamelott (M6)", platform: "Télévision", status: "confirmed",
    categories: ["films-series", "reactions"], quote: ["On en a gros"], misspelling: ["kamelott"],
    work: ["Kaamelott"], character: ["Perceval"], emotion: ["enervé", "frustré"], situation: ["se plaindre"],
  },
  {
    slug: "distracted-boyfriend", title: "Le petit ami distrait",
    description: "Un homme se retourne sur une passante sous le regard outré de sa compagne. Chaque personnage reçoit une étiquette pour illustrer une tentation.",
    context: "Photo de banque d'images d'Antonio Guillem (2015), devenue un format de meme en 2017.",
    media_type: "image", language: "multi", era: [2015, 2017], origin: "Banque d'images (Antonio Guillem)", status: "confirmed",
    categories: ["photos-stock", "reactions"], alias: ["Distracted Boyfriend", "le mec qui regarde une autre fille", "copain distrait"],
    emotion: ["jaloux", "tenté"], situation: ["regarde une autre", "infidélité", "choisir entre deux choses"], keyword: ["couple", "tentation"],
  },
  {
    slug: "this-is-fine", title: "This is fine",
    description: "Un chien sirote son café dans une pièce en flammes en répétant que tout va bien. Symbole du déni face à la catastrophe.",
    context: "Strip « On Fire » de KC Green, publié dans la BD en ligne Gunshow en 2013.",
    media_type: "image", language: "en", era: [2013], origin: "Gunshow (KC Green)", platform: "BD en ligne", status: "confirmed",
    categories: ["bd-dessins", "reactions", "animaux"], alias: ["tout va bien", "le chien dans le feu"], quote: ["This is fine"],
    emotion: ["calme", "déni"], situation: ["tout brûle", "catastrophe", "incendie", "lundi au travail"], keyword: ["chien", "feu"], sticker: true,
  },
  {
    slug: "drakeposting", title: "Drake qui refuse puis approuve",
    description: "Deux cases : le rappeur détourne la tête d'un côté, sourit de l'autre. Le format compare ce qu'on rejette et ce qu'on préfère.",
    context: "Captures du clip « Hotline Bling » (2015).",
    media_type: "image", language: "en", era: [2015], origin: "Clip « Hotline Bling »", status: "confirmed",
    categories: ["reactions"], alias: ["Drakeposting", "Drake hotline bling", "Drake non oui"],
    emotion: ["approbation", "refus"], situation: ["préférer", "choisir"], keyword: ["non oui"],
  },
  {
    slug: "woman-yelling-at-cat", title: "La femme qui crie sur un chat",
    description: "À gauche, une femme en larmes pointe du doigt en criant. À droite, un chat blanc attablé devant une assiette, l'air dédaigneux.",
    context: "Assemblage de 2019 entre une scène de The Real Housewives of Beverly Hills et la photo du chat Smudge.",
    media_type: "image", language: "en", era: [2019], origin: "Montage d'une émission de télé-réalité et d'une photo de chat", status: "confirmed",
    categories: ["reactions", "animaux", "television"], alias: ["Woman yelling at a cat", "Smudge the cat", "chat à table"],
    emotion: ["colère", "mépris"], situation: ["dispute", "crier"], keyword: ["chat", "salade"], sticker: true,
  },
  {
    slug: "hide-the-pain-harold", title: "Hide the Pain Harold",
    description: "Un homme âgé sourit devant l'objectif, mais son regard trahit une profonde lassitude. Il incarne le sourire forcé.",
    context: "Photos de banque d'images posées par András Arató, repérées sur les forums vers 2011.",
    media_type: "image", language: "multi", country: "hu", era: [2011], origin: "Banque d'images", status: "confirmed",
    categories: ["photos-stock", "reactions"], alias: ["Harold", "le vieux qui cache sa douleur", "sourire forcé"],
    emotion: ["gêne", "souffrance", "malaise"], situation: ["sourire gêné", "faire bonne figure"], keyword: ["papy"],
  },
  {
    slug: "doge", title: "Doge",
    description: "Un shiba inu jette un regard en coin, entouré de petites phrases en Comic Sans à la grammaire volontairement cassée.",
    context: "Photo de la chienne Kabosu publiée en 2010 ; le format explose en 2013.",
    media_type: "image", language: "en", country: "jp", era: [2010, 2013], origin: "Photo de blog", status: "confirmed",
    categories: ["animaux", "internet-historique"], alias: ["Kabosu", "chien shiba", "such wow"], quote: ["Such wow", "Much wow"],
    emotion: ["méfiant"], keyword: ["chien", "shiba"], sticker: true,
  },
  {
    slug: "grumpy-cat", title: "Grumpy Cat",
    description: "Une chatte à la moue renfrognée permanente, devenue le visage officiel de la mauvaise humeur.",
    media_type: "image", language: "en", country: "us", era: [2012], origin: "Photo partagée sur Reddit", platform: "Reddit", status: "confirmed",
    categories: ["animaux", "internet-historique", "reactions"], alias: ["Tardar Sauce", "chat grincheux", "chat ronchon"],
    emotion: ["grincheux", "blasé"], situation: ["refus"], keyword: ["chat"], sticker: true,
  },
  {
    slug: "rickroll", title: "Rickroll",
    description: "Un lien prometteur qui mène en réalité au clip de « Never Gonna Give You Up ». Le piège le plus célèbre d'Internet.",
    context: "Le clip date de 1987 ; le détournement apparaît sur les forums vers 2007.",
    media_type: "video", language: "en", era: [1987, 2007], origin: "Clip de Rick Astley", status: "confirmed",
    categories: ["videos-virales", "internet-historique"], alias: ["Rick Astley", "Never gonna give you up", "rickrolled"],
    situation: ["piège", "faux lien", "blague"], keyword: ["danse"],
    link: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  },
  {
    slug: "trollface", title: "Trollface",
    description: "Un visage dessiné sous Paint au sourire carnassier, signature de celui qui provoque pour s'amuser.",
    context: "Dessin publié en 2008 sur DeviantArt.",
    media_type: "image", language: "multi", era: [2008], origin: "Dessin sous Paint", platform: "DeviantArt", status: "confirmed",
    categories: ["internet-historique", "bd-dessins"], alias: ["troll face", "problem?"], quote: ["Problem?"],
    emotion: ["moqueur", "fier"], situation: ["troller", "provoquer"], keyword: ["rage comic"], sticker: true,
  },
  {
    slug: "success-kid", title: "Success Kid",
    description: "Un bébé sur la plage serre une poignée de sable d'un air conquérant. Il célèbre les petites victoires.",
    context: "Photo de famille prise en 2007.",
    media_type: "image", language: "en", country: "us", era: [2007], origin: "Photo de famille", status: "confirmed",
    categories: ["reactions", "internet-historique"], alias: ["bébé poing fermé", "bebe victoire"],
    emotion: ["fier", "victoire"], situation: ["réussir", "petite victoire"], keyword: ["bébé", "enfant"], sticker: true,
  },
  {
    slug: "disaster-girl", title: "Disaster Girl",
    description: "Une fillette sourit malicieusement face à l'objectif pendant qu'une maison brûle derrière elle.",
    context: "Photo de 2004 prise lors d'un exercice de pompiers.",
    media_type: "image", language: "en", country: "us", era: [2004], origin: "Photo de famille", status: "confirmed",
    categories: ["reactions", "internet-historique"], alias: ["la fille devant la maison qui brûle", "fillette incendie"],
    emotion: ["fier", "moqueur"], situation: ["catastrophe", "incendie", "coupable"], keyword: ["enfant", "feu"],
  },
  {
    slug: "bad-luck-brian", title: "Bad Luck Brian",
    description: "Une photo de classe en pull à carreaux et appareil dentaire, devenue l'emblème des pires coups du sort.",
    media_type: "image", language: "en", country: "us", era: [2012], origin: "Photo de classe", status: "confirmed",
    categories: ["internet-historique"], alias: ["Brian pas de chance"],
    emotion: ["malchance"], situation: ["échec", "tout rate"], keyword: ["photo de classe"],
  },
  {
    slug: "is-this-a-pigeon", title: "Is this a pigeon?",
    description: "Un personnage d'anime désigne un papillon en se demandant si c'est un pigeon. Le format moque les erreurs d'interprétation.",
    context: "Image tirée de l'anime « The Brave Fighter of Sun Fighbird » (1990).",
    media_type: "image", language: "en", country: "jp", era: [1990, 2011], origin: "Anime japonais", status: "confirmed",
    categories: ["reactions", "bd-dessins"], alias: ["c'est un pigeon ?", "papillon pigeon"], quote: ["Is this a pigeon?"],
    emotion: ["confus"], situation: ["se tromper", "mal comprendre"],
  },
  {
    slug: "galaxy-brain", title: "Le cerveau qui s'illumine",
    description: "Une échelle de cerveaux de plus en plus lumineux, pour classer des idées de la plus banale à la plus absurdement « géniale ».",
    media_type: "image", language: "en", era: [2017], origin: "Format communautaire", status: "estimated",
    categories: ["reactions"], alias: ["Expanding brain", "Galaxy brain", "cerveau galaxie"],
    situation: ["idée géniale", "ironie"], keyword: ["cerveau", "intelligence"],
  },
  {
    slug: "surprised-pikachu", title: "Pikachu surpris",
    description: "Une créature jaune bouche bée face à une conséquence pourtant évidente. Sert à moquer la surprise de ceux qui l'avaient cherchée.",
    context: "Capture de la série animée Pokémon, populaire comme réaction à partir de 2018.",
    media_type: "image", language: "multi", country: "jp", era: [1997, 2018], origin: "Série animée Pokémon", status: "confirmed",
    categories: ["reactions"], alias: ["Surprised Pikachu", "pikachu choqué"],
    emotion: ["choqué", "surpris"], situation: ["conséquence prévisible"],
  },
  {
    slug: "two-buttons", title: "Les deux boutons",
    description: "Un personnage en sueur hésite entre deux boutons rouges. Le dilemme impossible illustré.",
    media_type: "image", language: "en", era: [2015], origin: "BD en ligne", status: "estimated",
    categories: ["bd-dessins", "reactions"], alias: ["Two buttons", "Daily struggle", "dilemme deux boutons"],
    emotion: ["stress", "hésitation"], situation: ["choisir", "dilemme"],
  },
  {
    slug: "change-my-mind", title: "Change my mind",
    description: "Un homme attablé sur un campus derrière une pancarte provocante, qui invite les passants à le contredire.",
    media_type: "image", language: "en", country: "us", era: [2018], origin: "Photo d'un tournage en plein air", status: "confirmed",
    categories: ["reactions", "politique"], alias: ["Prove me wrong", "convainquez-moi du contraire"], quote: ["Change my mind"],
    situation: ["opinion", "débat", "provocation"],
  },
  {
    slug: "roll-safe", title: "Roll Safe",
    description: "Un homme se tapote la tempe avec un sourire entendu, comme s'il venait d'avoir une idée imparable… qui ne l'est pas.",
    context: "Image tirée de la websérie britannique « Hood Documentary » (2016).",
    media_type: "image", language: "en", country: "gb", era: [2016, 2017], origin: "Websérie", status: "confirmed",
    categories: ["reactions"], alias: ["le mec qui se tape la tête", "think about it", "guy tapping head"],
    emotion: ["malin", "fier"], situation: ["fausse bonne idée", "logique absurde"],
  },
  {
    slug: "blinking-white-guy", title: "Le gars qui cligne des yeux",
    description: "Un homme cligne des yeux, incrédule, en tournant la tête. La réaction parfaite face à une phrase absurde.",
    context: "Extrait d'une vidéo publiée en 2013, devenu un GIF de réaction en 2017.",
    media_type: "gif", language: "en", country: "us", era: [2013, 2017], origin: "Vidéo d'un site de jeux vidéo", status: "confirmed",
    categories: ["reactions"], alias: ["Blinking guy", "blinking white guy", "le mec qui cligne des yeux"],
    emotion: ["choqué", "incrédule", "confus"], situation: ["regarde la caméra", "réaction", "c'est impossible"], sticker: true,
  },
  {
    slug: "mocking-spongebob", title: "Bob l'éponge moqueur",
    description: "Une pose de poulet ridicule accompagnée d'un texte en aLtErNaNt les majuscules pour singer l'argument d'un autre.",
    media_type: "image", language: "en", country: "us", era: [2017], origin: "Série animée « Bob l'éponge »", status: "confirmed",
    categories: ["reactions", "bd-dessins"], alias: ["Mocking SpongeBob", "spongebob moqueur", "bob leponge poulet"],
    emotion: ["moqueur"], situation: ["se moquer", "répéter en se moquant"],
  },
  {
    slug: "leo-toast", title: "Le toast de Gatsby",
    description: "Un homme en smoking lève sa coupe vers l'objectif, sourire éclatant, sous un feu d'artifice.",
    context: "Scène du film « Gatsby le Magnifique » (2013).",
    media_type: "image", language: "en", country: "us", era: [2013], origin: "Film « The Great Gatsby »", status: "confirmed",
    categories: ["films-series", "reactions"], alias: ["Leonardo DiCaprio cheers", "Gatsby toast", "Leo qui trinque"],
    emotion: ["fier", "félicitations"], situation: ["trinquer", "célébrer", "victoire"],
  },
  {
    slug: "confused-nick-young", title: "Nick Young perplexe",
    description: "Un basketteur fronce les sourcils, mains levées, entouré de points d'interrogation. L'incompréhension totale.",
    media_type: "image", language: "en", country: "us", era: [2015], origin: "Websérie documentaire", status: "confirmed",
    categories: ["reactions", "sport"], alias: ["Confused Nick Young", "Nick Young question marks", "points d'interrogation"],
    emotion: ["confus", "perdu"], situation: ["ne pas comprendre"],
  },
  {
    slug: "math-lady", title: "La dame qui calcule",
    description: "Une femme fixe le vide pendant que des équations flottent autour d'elle. Pour les moments où rien n'a de sens.",
    context: "Image tirée de la telenovela brésilienne « Senhora do Destino » (2004), devenue virale vers 2016.",
    media_type: "gif", language: "pt", country: "br", era: [2004, 2016], origin: "Telenovela brésilienne", status: "confirmed",
    categories: ["reactions", "television"], alias: ["Math Lady", "Confused math lady", "la femme et les maths"],
    emotion: ["confus", "perdu"], situation: ["calculer", "réfléchir", "ne pas comprendre"],
  },
  {
    slug: "kermit-tea", title: "Kermit sirote son thé",
    description: "La grenouille boit une gorgée de thé après une remarque piquante : « mais ça ne me regarde pas ».",
    media_type: "image", language: "en", era: [2014], origin: "Image publicitaire détournée", status: "estimated",
    categories: ["reactions"], alias: ["But that's none of my business", "Kermit thé"], quote: ["But that's none of my business"],
    emotion: ["moqueur", "indifférent"], situation: ["sous-entendu", "critique passive"],
  },
  {
    slug: "evil-kermit", title: "Kermit et son double maléfique",
    description: "Kermit face à une silhouette encapuchonnée identique qui lui souffle la mauvaise décision.",
    media_type: "image", language: "en", era: [2016], origin: "Capture d'un film des Muppets", status: "estimated",
    categories: ["reactions"], alias: ["Evil Kermit", "Kermit capuche"],
    situation: ["tentation", "mauvaise idée", "conscience"],
  },
  {
    slug: "bernie-mittens", title: "Bernie et ses moufles",
    description: "Un homme âgé assis bras croisés sur une chaise pliante, emmitouflé dans de grosses moufles, pendant une cérémonie officielle.",
    context: "Photo prise lors de l'investiture présidentielle américaine de janvier 2021.",
    media_type: "image", language: "en", country: "us", era: [2021], origin: "Photo de presse", status: "confirmed",
    categories: ["politique", "reactions"], alias: ["Bernie mittens", "Bernie Sanders moufles"],
    emotion: ["blasé", "patient"], situation: ["attendre", "avoir froid"],
  },
  {
    slug: "coffin-dance", title: "La danse du cercueil",
    description: "Des porteurs ghanéens dansent en portant un cercueil sur un morceau électro. Utilisé pour annoncer une issue fatale.",
    context: "Reportage de 2017 sur des porteurs funéraires au Ghana ; le mème explose en 2020.",
    media_type: "video", language: "multi", country: "gh", era: [2017, 2020], origin: "Reportage télévisé", status: "confirmed",
    categories: ["videos-virales"], alias: ["Coffin Dance", "Dancing pallbearers", "porteurs de cercueil"],
    situation: ["échec", "fin", "chute"], keyword: ["danse", "enterrement"],
  },
  {
    slug: "nyan-cat", title: "Nyan Cat",
    description: "Un chat pixelisé au corps de pop-tart traverse l'espace en laissant une traînée arc-en-ciel.",
    media_type: "gif", language: "multi", era: [2011], origin: "Animation en pixel art", status: "confirmed",
    categories: ["internet-historique", "animaux"], alias: ["chat arc en ciel", "pop tart cat"],
    keyword: ["chat", "arc-en-ciel", "pixel"], sticker: true,
  },
  {
    slug: "on-est-pas-bien-la", title: "On n'est pas bien, là ?",
    description: "Deux amis savourent l'instant, détendus, à l'ombre. La réplique célèbre la paresse heureuse.",
    context: "Film « Les Valseuses » de Bertrand Blier (1974).",
    media_type: "video", language: "fr", country: "fr", era: [1974], origin: "Film « Les Valseuses »", status: "confirmed",
    categories: ["films-series"], quote: ["On n'est pas bien là ?", "Paisibles, à la fraîche"],
    work: ["Les Valseuses"], emotion: ["calme", "détendu"], situation: ["vacances", "se reposer"],
  },
  {
    slug: "barrez-vous-cons-de-mimes", title: "Barrez-vous, cons de mimes !",
    description: "Un personnage chasse des mimes avec une exaspération légendaire.",
    context: "Film « La Cité de la peur » des Nuls (1994).",
    media_type: "video", language: "fr", country: "fr", era: [1994], origin: "Film « La Cité de la peur »", status: "confirmed",
    categories: ["films-series"], quote: ["Barrez-vous cons de mimes"], misspelling: ["cite de la peur"],
    work: ["La Cité de la peur"], emotion: ["énervé"], situation: ["chasser quelqu'un"],
  },
  {
    slug: "comment-est-votre-blanquette", title: "Comment est votre blanquette ?",
    description: "Un agent secret aussi sûr de lui qu'inapproprié pose une question culinaire au pire moment.",
    context: "Film « OSS 117 : Le Caire, nid d'espions » (2006).",
    media_type: "video", language: "fr", country: "fr", era: [2006], origin: "Film « OSS 117 »", status: "confirmed",
    categories: ["films-series"], quote: ["Comment est votre blanquette ?"], misspelling: ["oss117", "blanquete"],
    work: ["OSS 117"], character: ["Hubert Bonisseur de La Bath"], situation: ["manger", "question gênante"], emotion: ["gêne"],
  },
  {
    slug: "juste-leblanc", title: "Il s'appelle Juste Leblanc",
    description: "Un dialogue de sourds autour d'un prénom qui ressemble à un adverbe.",
    context: "Film « Le Dîner de cons » de Francis Veber (1998).",
    media_type: "video", language: "fr", country: "fr", era: [1998], origin: "Film « Le Dîner de cons »", status: "confirmed",
    categories: ["films-series"], quote: ["Il s'appelle Juste Leblanc", "Il n'a pas de prénom ?"],
    work: ["Le Dîner de cons"], emotion: ["confus"], situation: ["quiproquo", "malentendu"],
  },
  {
    slug: "pas-de-bras-pas-de-chocolat", title: "Pas de bras, pas de chocolat",
    description: "Une blague d'un humour noir assumé, lancée avec un grand sourire.",
    context: "Film « Intouchables » (2011).",
    media_type: "video", language: "fr", country: "fr", era: [2011], origin: "Film « Intouchables »", status: "confirmed",
    categories: ["films-series"], quote: ["Pas de bras, pas de chocolat"], work: ["Intouchables"],
    emotion: ["moqueur"], situation: ["blague", "refus"],
  },
  {
    slug: "monopole-du-coeur", title: "Vous n'avez pas le monopole du cœur",
    description: "Une réplique de débat présidentiel restée comme l'archétype de la petite phrase qui marque.",
    context: "Débat télévisé de l'élection présidentielle française de 1974.",
    media_type: "video", language: "fr", country: "fr", era: [1974], origin: "Débat présidentiel télévisé", status: "confirmed",
    categories: ["politique", "television"], quote: ["Vous n'avez pas le monopole du cœur"],
    situation: ["débat", "répartie"],
  },
  {
    slug: "ah-que-coucou", title: "Ah que coucou !",
    description: "Le salut traînant d'une marionnette de chanteur, devenu une façon de dire bonjour dans toutes les cours de récré.",
    context: "Marionnette des « Guignols de l'info » (Canal+), années 1990.",
    media_type: "video", language: "fr", country: "fr", era: [1990, 1999], origin: "Les Guignols de l'info (Canal+)", status: "estimated",
    categories: ["television"], quote: ["Ah que coucou"], misspelling: ["aque coucou", "a que coucou"],
    work: ["Les Guignols de l'info"], situation: ["dire bonjour", "salut"],
  },
  {
    slug: "jcvd-aware", title: "JCVD est « aware »",
    description: "Des interviews où l'acteur mêle philosophie personnelle et anglicismes, résumées par un mot : aware.",
    context: "Interviews télévisées des années 2000 ; datation à préciser.",
    media_type: "video", language: "fr", country: "be", era: [2000, 2009], origin: "Interviews télévisées", status: "estimated",
    categories: ["television"], alias: ["Jean-Claude Van Damme aware", "JCVD"], quote: ["Aware"], misspelling: ["van dam", "jcvd awere"],
    person: ["Jean-Claude Van Damme"], situation: ["philosophie", "interview"], keyword: ["conscient"],
  },
  {
    slug: "you-shall-not-pass", title: "Vous ne passerez pas !",
    description: "Un magicien frappe le pont de son bâton pour barrer la route à un démon de feu.",
    context: "Film « Le Seigneur des anneaux : La Communauté de l'anneau » (2001).",
    media_type: "video", language: "multi", era: [2001], origin: "Film « Le Seigneur des anneaux »", status: "confirmed",
    categories: ["films-series", "reactions"], alias: ["You shall not pass", "Tu ne passeras pas"], quote: ["You shall not pass", "Vous ne passerez pas"],
    work: ["Le Seigneur des anneaux"], character: ["Gandalf"], situation: ["refus", "interdire", "bloquer"],
  },
  {
    slug: "one-does-not-simply", title: "One does not simply…",
    description: "Un guerrier explique, la main en l'air, qu'on n'entre pas « simplement » dans un lieu périlleux. Format pour souligner qu'une tâche est plus dure qu'elle n'en a l'air.",
    context: "Film « Le Seigneur des anneaux : La Communauté de l'anneau » (2001).",
    media_type: "image", language: "en", era: [2001], origin: "Film « Le Seigneur des anneaux »", status: "confirmed",
    categories: ["films-series", "internet-historique"], alias: ["On ne rentre pas si facilement dans le Mordor", "Boromir meme"],
    quote: ["One does not simply walk into Mordor"], work: ["Le Seigneur des anneaux"], character: ["Boromir"], situation: ["c'est impossible", "difficile"],
  },
  {
    slug: "particular-set-of-skills", title: "Un ensemble de compétences très particulières",
    description: "Un père menace au téléphone, d'une voix calme, les ravisseurs de sa fille.",
    context: "Film « Taken » (2008).",
    media_type: "video", language: "en", era: [2008], origin: "Film « Taken »", status: "confirmed",
    categories: ["films-series"], alias: ["I will find you", "Taken téléphone"], quote: ["I have a very particular set of skills", "I will find you"],
    work: ["Taken"], emotion: ["menaçant", "calme"], situation: ["menace", "téléphone"],
  },
  {
    slug: "sad-keanu", title: "Sad Keanu",
    description: "Un acteur photographié seul sur un banc, mangeant un sandwich, l'air abattu.",
    media_type: "image", language: "en", country: "us", era: [2010], origin: "Photo de paparazzi", status: "confirmed",
    categories: ["internet-historique"], alias: ["Keanu triste", "Keanu sur un banc"],
    emotion: ["triste", "seul"], situation: ["manger seul", "solitude"],
  },
  {
    slug: "dramatic-chipmunk", title: "Le rongeur dramatique",
    description: "Un petit animal tourne brusquement la tête vers la caméra sur trois notes de musique dramatiques. Cinq secondes de suspense absolu.",
    context: "Extrait d'une émission japonaise mis en ligne sur YouTube en 2007.",
    media_type: "video", language: "multi", era: [2007], origin: "Vidéo YouTube", platform: "YouTube", status: "confirmed",
    categories: ["videos-virales", "animaux", "internet-historique"], alias: ["Dramatic Chipmunk", "Dramatic look", "écureuil dramatique", "marmotte dramatique"],
    emotion: ["choqué", "dramatique"], situation: ["regarde la caméra", "tourne la tête", "révélation"],
    link: "https://www.youtube.com/watch?v=a1Y73sPHKxw",
  },
  {
    slug: "charlie-bit-my-finger", title: "Charlie bit my finger",
    description: "Deux jeunes frères : le cadet mord le doigt de l'aîné, qui proteste d'une voix inoubliable.",
    media_type: "video", language: "en", country: "gb", era: [2007], origin: "Vidéo familiale", platform: "YouTube", status: "confirmed",
    categories: ["videos-virales", "internet-historique"], alias: ["Charlie m'a mordu le doigt"], quote: ["Charlie bit me"],
    emotion: ["douleur"], situation: ["enfant", "mordre"], keyword: ["bébé", "frères"],
  },
  {
    slug: "keyboard-cat", title: "Keyboard Cat",
    description: "Un chat en t-shirt « joue » du synthé. On le convoque pour faire sortir de scène quelqu'un qui vient de se ridiculiser.",
    context: "Vidéo tournée dans les années 1980, devenue un mème vers 2009.",
    media_type: "video", language: "multi", era: [1984, 2009], origin: "Vidéo amateur", status: "estimated",
    categories: ["videos-virales", "animaux", "internet-historique"], alias: ["Play him off keyboard cat", "chat au clavier", "chat synthé"],
    situation: ["échec", "fin", "chute"], keyword: ["chat", "musique"],
  },
  {
    slug: "numa-numa", title: "Numa Numa",
    description: "Un jeune homme chante en playback face à sa webcam avec une énergie communicative. Une des premières vidéos virales.",
    media_type: "video", language: "multi", country: "us", era: [2004], origin: "Vidéo webcam", status: "confirmed",
    categories: ["videos-virales", "internet-historique"], alias: ["Numa Numa guy", "Dragostea din tei webcam"],
    emotion: ["joie"], situation: ["chanter", "playback", "danser"],
  },
  {
    slug: "crying-jordan", title: "Crying Jordan",
    description: "Le visage d'une légende du basket en larmes, collé sur toute défaite, réelle ou imaginaire.",
    context: "Photo d'un discours de 2009, devenue un mème vers 2015.",
    media_type: "image", language: "en", country: "us", era: [2009, 2015], origin: "Photo de presse", status: "confirmed",
    categories: ["sport", "reactions"], alias: ["Michael Jordan qui pleure", "Jordan crying"],
    emotion: ["triste", "pleurer"], situation: ["défaite", "échec"],
  },
  {
    slug: "side-eye-chloe", title: "Side Eye Chloe",
    description: "Une petite fille sur la banquette arrière jette un regard en coin dubitatif.",
    context: "Vidéo familiale de 2013.",
    media_type: "image", language: "en", country: "us", era: [2013], origin: "Vidéo familiale", status: "confirmed",
    categories: ["reactions"], alias: ["Chloe regard", "la petite fille qui regarde bizarrement", "regard en coin"],
    emotion: ["méfiant", "dubitatif", "bizarre"], situation: ["regarde bizarrement", "regard en coin"], keyword: ["enfant"], sticker: true,
  },
  {
    slug: "monkey-puppet", title: "Le singe gêné",
    description: "Une marionnette de singe détourne les yeux à droite puis à gauche, mal à l'aise. Le malaise en deux images.",
    context: "Extrait d'une émission jeunesse japonaise, populaire comme réaction vers 2016.",
    media_type: "gif", language: "multi", country: "jp", era: [2016], origin: "Émission télévisée japonaise", status: "estimated",
    categories: ["reactions", "animaux", "television"], alias: ["Awkward look monkey", "Monkey puppet", "singe qui détourne le regard"],
    emotion: ["gêne", "malaise"], situation: ["détourner le regard", "faire semblant de ne pas voir", "regarde la caméra"], sticker: true,
  },
  {
    slug: "ok-boomer", title: "OK boomer",
    description: "Deux mots pour clore un échange avec quelqu'un jugé déconnecté de son époque.",
    media_type: "text", language: "en", era: [2019], origin: "Réseaux sociaux", status: "estimated",
    categories: ["reactions"], quote: ["OK boomer"], situation: ["clash de générations", "répartie"], keyword: ["vieux"],
  },
];

/** Relations entre références du catalogue de départ. */
export const RELATIONS: [string, string, "same_origin" | "related"][] = [
  ["c-est-pas-faux", "le-gras-c-est-la-vie", "same_origin"],
  ["c-est-pas-faux", "on-en-a-gros", "same_origin"],
  ["you-shall-not-pass", "one-does-not-simply", "same_origin"],
  ["kermit-tea", "evil-kermit", "related"],
  ["this-is-fine", "disaster-girl", "related"],
  ["blinking-white-guy", "dramatic-chipmunk", "related"],
  ["side-eye-chloe", "monkey-puppet", "related"],
  ["keyboard-cat", "coffin-dance", "related"],
];

export const EDITORIAL_COLLECTIONS = [
  {
    slug: "kaamelott-l-essentiel", title: "Kaamelott, l'essentiel",
    description: "Les répliques qu'on cite sans même avoir vu la série.",
    refs: ["c-est-pas-faux", "on-en-a-gros", "le-gras-c-est-la-vie"],
  },
  {
    slug: "archives-2004-2010", title: "Archives du Web, 2004-2010",
    description: "Webcams, forums et premiers YouTube : avant les réseaux sociaux.",
    refs: ["numa-numa", "charlie-bit-my-finger", "dramatic-chipmunk", "trollface", "rickroll", "success-kid", "sad-keanu"],
  },
  {
    slug: "repondre-sans-ecrire", title: "Répondre sans écrire un mot",
    description: "Des réactions qui remplacent un paragraphe.",
    refs: ["blinking-white-guy", "side-eye-chloe", "monkey-puppet", "this-is-fine", "math-lady", "surprised-pikachu"],
  },
];

export const SOURCES = [
  { slug: "wikidata", name: "Wikidata", connector: "wikidata", enabled: true, access_mode: "Point d'accès SPARQL public, sans clé", limits: "Usage raisonnable, User-Agent identifié, requêtes de 60 s maximum", reuse_terms: "Données sous licence CC0 (réutilisation libre) ; les articles Wikipédia liés restent sous CC BY-SA", reliability: 5, requires_key: null, sync_interval_minutes: 1440, config: { limit: 1000, offset: 0 } },
  { slug: "wikimedia-commons", name: "Wikimedia Commons", connector: "wikimedia", access_mode: "API publique (MediaWiki), sans clé", limits: "Politesse : 1 requête/s, User-Agent identifié", reuse_terms: "Licences libres variables par fichier (CC BY, CC BY-SA, domaine public) : attribution obligatoire selon la licence", reliability: 5, requires_key: null, sync_interval_minutes: 1440, config: { query: "internet meme", limit: 20 } },
  { slug: "internet-archive", name: "Internet Archive", connector: "internet_archive", access_mode: "API de recherche avancée publique, sans clé", limits: "Usage raisonnable", reuse_terms: "Droits variables selon chaque élément ; beaucoup d'éléments ne sont pas réutilisables", reliability: 4, requires_key: null, sync_interval_minutes: 1440, config: { query: "subject:(internet meme)", limit: 20 } },
  { slug: "giphy", name: "GIPHY", connector: "giphy", access_mode: "API officielle avec clé gratuite", limits: "Clé bêta : 100 appels/heure", reuse_terms: "Intégration via l'API et attribution « Powered by GIPHY » ; pas de réhébergement des fichiers", reliability: 4, requires_key: "GIPHY_API_KEY", sync_interval_minutes: 360, config: { endpoint: "trending", limit: 25, lang: "fr" } },
  { slug: "tenor", name: "Tenor (Google)", connector: "tenor", access_mode: "API Tenor v2 avec clé Google Cloud", limits: "Quotas Google Cloud", reuse_terms: "Attribution Tenor requise ; affichage via les URLs de l'API", reliability: 4, requires_key: "TENOR_API_KEY", sync_interval_minutes: 360, config: { endpoint: "featured", limit: 25, locale: "fr_FR" } },
  { slug: "youtube", name: "YouTube", connector: "youtube", access_mode: "YouTube Data API v3 avec clé", limits: "10 000 unités/jour par défaut", reuse_terms: "Lecture uniquement via le lecteur intégré officiel ; pas de téléchargement", reliability: 4, requires_key: "YOUTUBE_API_KEY", sync_interval_minutes: 720, config: { query: "meme", regionCode: "FR", limit: 20 } },
  { slug: "reddit", name: "Reddit", connector: "reddit", access_mode: "API OAuth (application) — accord requis pour un usage commercial", limits: "100 requêtes/minute par client OAuth", reuse_terms: "Contenus appartenant aux auteurs ; lien vers la publication d'origine uniquement", reliability: 3, requires_key: "REDDIT_CLIENT_ID", sync_interval_minutes: 180, config: { subreddits: ["memes", "rance", "france"], limit: 25 } },
  { slug: "knowyourmeme-rss", name: "Know Your Meme (flux RSS)", connector: "rss", access_mode: "Flux RSS public", limits: "Une lecture toutes les quelques heures", reuse_terms: "Titres et liens seulement ; textes et images protégés", reliability: 4, requires_key: null, sync_interval_minutes: 360, config: { url: "https://knowyourmeme.com/memes.rss" } },
  { slug: "instagram", name: "Instagram", connector: "manual", access_mode: "Aucune API publique pour lire les contenus d'autres comptes", limits: "Non synchronisable automatiquement", reuse_terms: "Ajout manuel d'un lien d'intégration officiel uniquement", reliability: 2, requires_key: null, sync_interval_minutes: 1440, config: {} },
  { slug: "tiktok", name: "TikTok", connector: "manual", access_mode: "Research API réservée aux chercheurs agréés ; pas d'accès général", limits: "Non synchronisable automatiquement", reuse_terms: "Ajout manuel d'un lien d'intégration officiel uniquement", reliability: 2, requires_key: null, sync_interval_minutes: 1440, config: {} },
];

export const AUTOMATIONS = [
  { slug: "sync-sources", name: "Synchroniser les sources", description: "Interroge chaque source activée selon sa fréquence.", job_kind: "sources.sync_due", interval_minutes: 30, enabled: true },
  { slug: "trends", name: "Calculer les tendances", description: "Analyse les recherches, consultations et nouveautés des sources.", job_kind: "trends.compute", interval_minutes: 60, enabled: true },
  { slug: "quality", name: "Contrôler la qualité du catalogue", description: "Repère métadonnées manquantes, doublons probables et liens morts.", job_kind: "quality.scan", interval_minutes: 720, enabled: true },
  { slug: "embeddings", name: "Calculer les embeddings", description: "Indexation sémantique si un fournisseur est configuré.", job_kind: "embeddings.index", interval_minutes: 60, enabled: true },
  { slug: "cleanup", name: "Nettoyage et rétention", description: "Supprime sessions expirées, jetons utilisés, journaux anciens selon la politique de conservation.", job_kind: "maintenance.cleanup", interval_minutes: 1440, enabled: true },
];
