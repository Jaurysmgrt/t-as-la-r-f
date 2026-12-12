import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RefWall } from "@/components/RefCard";
import { categoriesWithCounts, classicRefs, latestRefs, popularRefs, refsByCategory } from "@/server/catalog/queries";

export const dynamic = "force-dynamic";
type Params = Promise<{ rayon: string }>;

const SPECIAL: Record<string, { title: string; intro: string; load: (page: number) => ReturnType<typeof latestRefs> }> = {
  nouveautes: { title: "Nouveautés", intro: "Les dernières références ajoutées au catalogue.", load: (p) => latestRefs(48, (p - 1) * 48) },
  populaires: { title: "Les plus vues", intro: "Classées par consultations et partages réels.", load: (p) => popularRefs(48, (p - 1) * 48) },
  cultes: { title: "Cultes", intro: "Des références nées avant 2012, toujours citées.", load: () => classicRefs(60) },
};

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { rayon } = await params;
  if (SPECIAL[rayon]) return { title: SPECIAL[rayon].title };
  const cat = (await categoriesWithCounts()).find((c) => c.slug === rayon);
  return { title: cat?.name ?? "Rayon", description: cat?.description ?? undefined };
}

export default async function Rayon({ params, searchParams }: { params: Params; searchParams: Promise<{ page?: string }> }) {
  const { rayon } = await params;
  const page = Math.max(1, Number((await searchParams).page ?? 1) || 1);
  let title: string;
  let intro: string | null;
  let items;
  if (SPECIAL[rayon]) {
    ({ title, intro } = SPECIAL[rayon]);
    items = await SPECIAL[rayon].load(page);
  } else {
    const cat = (await categoriesWithCounts()).find((c) => c.slug === rayon);
    if (!cat) notFound();
    title = cat.name;
    intro = cat.description;
    items = await refsByCategory(rayon, 48, (page - 1) * 48);
  }
  return (
    <div className="container">
      <header className="page-head">
        <Link href="/explorer" className="small">Explorer</Link>
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
      </header>
      <div className="section" style={{ marginTop: "var(--s-6)" }}>
        {items.length ? <RefWall items={items} /> : (
          <div className="empty"><h3>Rien ici pour l&apos;instant</h3><p>Ce rayon attend ses premières références.</p><Link className="btn" href="/proposer">Proposer une référence</Link></div>
        )}
      </div>
      {items.length === 48 && (
        <nav className="pager"><Link className="btn" href={`?page=${page + 1}`}>Page suivante</Link></nav>
      )}
    </div>
  );
}
