import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RefWall } from "@/components/RefCard";
import { decadeLabel } from "@/lib/format";
import { refsByDecade } from "@/server/catalog/queries";

export const dynamic = "force-dynamic";
type Params = Promise<{ decennie: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const d = Number((await params).decennie);
  return { title: Number.isInteger(d) ? decadeLabel(d) : "Époque" };
}

export default async function Decade({ params }: { params: Params }) {
  const d = Number((await params).decennie);
  if (!Number.isInteger(d) || d % 10 !== 0 || d < 1900 || d > 2090) notFound();
  const items = await refsByDecade(d);
  return (
    <div className="container">
      <header className="page-head">
        <Link href="/epoques" className="small">Toutes les époques</Link>
        <h1>{decadeLabel(d)}</h1>
        <p>Rangées de la plus ancienne à la plus récente.</p>
      </header>
      <nav className="pager" style={{ justifyContent: "flex-start" }}>
        {d > 1920 && <Link className="btn btn-sm" href={`/epoques/${d - 10}`}>{decadeLabel(d - 10)}</Link>}
        {d < 2020 && <Link className="btn btn-sm" href={`/epoques/${d + 10}`}>{decadeLabel(d + 10)}</Link>}
      </nav>
      <div style={{ marginTop: "var(--s-5)" }}>
        {items.length ? <RefWall items={items} /> : <div className="empty"><h3>Pas encore de référence datée de cette époque</h3></div>}
      </div>
    </div>
  );
}
