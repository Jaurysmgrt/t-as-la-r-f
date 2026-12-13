/** Identité « Nuit électrique », la même que le site (voir docs/DESIGN.md). */
export const C = {
  bg: "#0C0E22",
  surface: "#181C45",
  surface2: "#14173A",
  line: "#272C5E",
  ink: "#F4F5FF",
  ink2: "#B9BEE6",
  ink3: "#8F95C4",
  blue: "#3D4BFF",
  blueSoft: "#9AA3FF",
  yellow: "#FFC93C",
  dark: "#0C0E22",
  white: "#FFFFFF",
};

/** Polices : Unbounded pour les titres, Instrument Sans pour le texte. */
export const F = {
  display: "Unbounded_600SemiBold",
  displayBold: "Unbounded_700Bold",
  body: "InstrumentSans_500Medium",
  bodySemi: "InstrumentSans_600SemiBold",
  bodyBold: "InstrumentSans_700Bold",
};

const TONES: { bg: string; ink: string }[] = [
  { bg: "#3D4BFF", ink: "#FFFFFF" },
  { bg: "#FF4D8D", ink: "#0C0E22" },
  { bg: "#FFC93C", ink: "#0C0E22" },
  { bg: "#2EE6C5", ink: "#0C0E22" },
  { bg: "#7A5CFF", ink: "#FFFFFF" },
  { bg: "#FF7A3D", ink: "#0C0E22" },
];

/** Teinte stable par fiche (même calcul que le site). */
export function toneFor(slug: string): { bg: string; ink: string } {
  let h = 0;
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
}

export const eraLabel = (e: { start: number; end: number } | null) => (!e ? null : e.start === e.end ? String(e.start) : `${e.start}–${e.end}`);
