/**
 * Informations légales centralisées (mentions légales, confidentialité, CGU, cookies).
 * Les valeurs personnelles se règlent par variables d'environnement, sans toucher au code.
 */
export const LEGAL = {
  site: "Trouve ta ref",
  url: process.env.APP_URL ?? "https://tas-la-ref.vercel.app",
  /** Éditeur et directeur de la publication */
  editor: process.env.LEGAL_EDITOR_NAME ?? "Jaurys Maigret",
  editorStatus: process.env.LEGAL_EDITOR_STATUS ?? "particulier, éditeur à titre non professionnel",
  /** Adresse postale : facultative pour un éditeur non professionnel (art. 6, III, 2 de la LCEN) */
  editorAddress: process.env.LEGAL_EDITOR_ADDRESS ?? null,
  /** E-mail public de contact ; à défaut, le formulaire /contact fait foi */
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? null,
  updatedAt: "14 décembre 2026",
  minAge: 15,
  host: {
    name: "Vercel Inc.",
    address: "440 N Barranca Ave #4133, Covina, CA 91723, États-Unis",
    site: "https://vercel.com",
  },
  database: {
    name: "Supabase Pte. Ltd.",
    address: "65 Chulia Street #38-02/03, OCBC Centre, Singapour 049513",
    site: "https://supabase.com",
    region: "serveurs Amazon Web Services situés à Paris (région eu-west-3)",
  },
} as const;

/** Lecteurs tiers intégrés aux fiches, soumis au consentement « contenus intégrés ». */
export const EMBED_PROVIDERS: Record<string, { name: string; policy: string }> = {
  youtube: { name: "YouTube (Google)", policy: "https://policies.google.com/privacy" },
  tiktok: { name: "TikTok", policy: "https://www.tiktok.com/legal/privacy-policy-eea" },
  instagram: { name: "Instagram (Meta)", policy: "https://privacycenter.instagram.com/policy" },
  vimeo: { name: "Vimeo", policy: "https://vimeo.com/privacy" },
  dailymotion: { name: "Dailymotion", policy: "https://legal.dailymotion.com/fr/politique-de-confidentialite/" },
  giphy: { name: "GIPHY", policy: "https://support.giphy.com/hc/en-us/articles/360032872931-GIPHY-Privacy-Policy" },
  tenor: { name: "Tenor (Google)", policy: "https://policies.google.com/privacy" },
};
