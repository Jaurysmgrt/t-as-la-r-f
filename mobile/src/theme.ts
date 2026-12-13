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
  lilac: "#C9BCFF",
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

/** Couleur d'une fiche selon son époque : du violet (ancien) au bleu ciel électrique (récent). */
export function eraTone(era: { start: number } | null): { bg: string; ink: string } {
  const y = era?.start;
  const bg = !y ? "#2A2F7A" : y < 2000 ? "#C2389E" : y < 2010 ? "#9B4DFF" : y < 2015 ? "#6236FF" : y < 2020 ? "#3D4BFF" : "#1793FF";
  return { bg, ink: "#FFFFFF" };
}

export const eraLabel = (e: { start: number; end: number } | null) => (!e ? null : e.start === e.end ? String(e.start) : `${e.start}–${e.end}`);
