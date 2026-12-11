import { db } from "../db";
import { normalize, phoneticText } from "../search/text";

/**
 * Recalcule les champs de recherche d'une référence à partir de son titre,
 * de ses termes (alias, répliques, mots-clés…), catégories, transcriptions et OCR.
 * Pondération : A = titre et alias, B = répliques, œuvre, personnages, mots-clés,
 * C = description, contexte, émotions et situations, D = transcriptions et texte détecté.
 */
export async function reindexRef(id: string): Promise<void> {
  const sql = db();
  const [ref] = await sql<{ title: string; description: string; context: string | null; ocr: string | null }[]>`
    SELECT r.title, r.description, r.context, m.ocr_text AS ocr
    FROM refs r LEFT JOIN media m ON m.id = r.primary_media_id WHERE r.id = ${id}`;
  if (!ref) return;
  const terms = await sql<{ term: string; kind: string }[]>`SELECT term, kind FROM ref_terms WHERE ref_id = ${id}`;
  const cats = await sql<{ name: string }[]>`
    SELECT c.name FROM ref_categories rc JOIN categories c ON c.id = rc.category_id WHERE rc.ref_id = ${id}`;
  const tr = await sql<{ text: string }[]>`SELECT text FROM transcripts WHERE ref_id = ${id} ORDER BY start_ms NULLS LAST LIMIT 200`;

  const by = (...kinds: string[]) => terms.filter((t) => kinds.includes(t.kind)).map((t) => t.term).join(" · ");
  const a = [ref.title, by("alias", "misspelling")].filter(Boolean).join(" · ");
  const b = [by("quote", "work", "character", "person", "keyword", "emotion", "situation")].filter(Boolean).join(" · ");
  const c = [ref.description, ref.context ?? "", by("emotion", "situation"), cats.map((x) => x.name).join(" ")].join(" ");
  const d = [tr.map((t) => t.text).join(" "), ref.ocr ?? ""].join(" ").slice(0, 20000);

  // Texte compact (normalisé) utilisé par les trigrammes et la phonétique
  const searchText = normalize([a, b].join(" · ")).slice(0, 4000);
  const phon = phoneticText([a, b].join(" ")).slice(0, 4000);

  await sql`
    UPDATE refs SET
      search_text = ${searchText},
      phonetic = ${phon},
      search_tsv =
        setweight(to_tsvector('simple_unaccent', ${a}), 'A') ||
        setweight(to_tsvector('simple_unaccent', ${b}), 'B') ||
        setweight(to_tsvector('simple_unaccent', ${d}), 'D'),
      search_tsv_fr =
        setweight(to_tsvector('fr_unaccent', ${a}), 'A') ||
        setweight(to_tsvector('fr_unaccent', ${c}), 'C'),
      updated_at = now()
    WHERE id = ${id}`;
}

export async function reindexAll(): Promise<number> {
  const ids = await db()<{ id: string }[]>`SELECT id FROM refs`;
  for (const { id } of ids) await reindexRef(id);
  return ids.length;
}
