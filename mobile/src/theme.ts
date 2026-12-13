/** Identité « guichet des souvenirs flous », la même que le site. */
export const C = {
  paper: "#EEF0F7",
  paper2: "#E2E6F3",
  ink: "#161A33",
  inkSoft: "#4A5075",
  periwinkle: "#A9B4F2",
  cobalt: "#2E3FD9",
  lemon: "#E8F06A",
  white: "#FFFFFF",
};

const TONES = ["#A9B4F2", "#C9D0F7", "#E8F06A", "#B9C7FF", "#D7DCF5", "#8E9BEA"];

/** Teinte stable par fiche (même principe que le site). */
export function toneFor(slug: string): string {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) | 0;
  return TONES[Math.abs(h) % TONES.length];
}

export const eraLabel = (e: { start: number; end: number } | null) => (!e ? null : e.start === e.end ? String(e.start) : `${e.start}–${e.end}`);
