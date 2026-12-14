import Link from "next/link";

type Rayon = { slug: string; name: string; count: number; cover: string | null };

/** Rayons en vignettes illustrées, à faire défiler du pouce. */
export function Rayons({ items }: { items: Rayon[] }) {
  return (
    <nav className="rayons" aria-label="Rayons">
      {items.filter((c) => c.count > 0).map((c) => (
        <Link key={c.slug} href={`/explorer/${c.slug}`} className="rayon">
          {c.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.cover} alt="" loading="lazy" referrerPolicy="no-referrer" />
          ) : null}
          <span className="rayon-name">{c.name}</span>
          <span className="rayon-count">{c.count}</span>
        </Link>
      ))}
    </nav>
  );
}

/** Humeurs : des raccourcis de recherche, façon stickers. */
export const MOODS: { label: string; q: string }[] = [
  { label: "mdr", q: "fou rire" },
  { label: "gênant", q: "malaise gêné" },
  { label: "choqué", q: "choqué" },
  { label: "énervé", q: "énervé" },
  { label: "bien fait", q: "bien fait moquerie" },
  { label: "la flemme", q: "flemme blasé" },
  { label: "triste", q: "triste" },
  { label: "victoire", q: "célébrer victoire" },
  { label: "panique", q: "paniqué" },
  { label: "je juge", q: "jugement regard" },
  { label: "sus", q: "soupçonneux sus" },
  { label: "dodo", q: "fatigué épuisé" },
];

export function Moods() {
  return (
    <nav className="moods" aria-label="Chercher par humeur">
      {MOODS.map((m, i) => (
        <Link key={m.label} href={`/recherche?q=${encodeURIComponent(m.q)}`} className="mood" data-i={i % 4}>
          {m.label}
        </Link>
      ))}
    </nav>
  );
}
