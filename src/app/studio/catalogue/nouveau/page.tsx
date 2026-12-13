import "@/server/heavy/ai-runtime";
import Link from "next/link";
import { db } from "@/server/db";
import { requireStudio } from "@/server/studio";
import { RefEditor } from "../RefEditor";

export const metadata = { title: "Nouvelle référence" };

export default async function New({ searchParams }: { searchParams: Promise<{ titre?: string }> }) {
  await requireStudio("catalog.edit", "/studio/catalogue/nouveau");
  const title = ((await searchParams).titre ?? "").slice(0, 140);
  const categories = await db()<{ id: number; name: string }[]>`SELECT id, name FROM categories ORDER BY position`;
  return (
    <>
      <header className="studio-head">
        <div><Link href="/studio/catalogue" className="small">Catalogue</Link><h1>Nouvelle référence</h1><p>Enregistre d&apos;abord la fiche ; tu pourras ensuite ajouter médias, sources, variantes et transcription.</p></div>
      </header>
      <RefEditor
        categories={categories}
        initial={{ title, slug: "", description: "", context: "", media_type: "image", language: "fr", origin_label: "", origin_platform: "", origin_country: "", era_start: "", era_end: "", origin_status: "unknown", metadata_status: "manual", moderation_status: "draft", rights_status: "link_only", license: "", external_url: "", embed_url: "", is_sticker: false, sensitive: false, terms: {}, categories: [] }}
      />
    </>
  );
}
