import { db } from "../db";
import { env } from "../env";
import { sha256 } from "../security";

/**
 * Fournisseurs d'embeddings interchangeables. Sans clé (offre gratuite), la
 * recherche reste hybride sans vecteurs : plein texte, trigrammes, phonétique et concepts.
 */
interface Provider {
  name: string;
  model: string;
  /** coût estimé en micro-dollars par 1000 tokens */
  microUsdPer1k: number;
  embed(texts: string[]): Promise<number[][]>;
}

function openai(): Provider {
  return {
    name: "openai",
    model: "text-embedding-3-small",
    microUsdPer1k: 20,
    async embed(texts) {
      const res = await fetch("https://api.openai.com/v1/embeddings", {
        method: "POST",
        headers: { Authorization: `Bearer ${env().OPENAI_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "text-embedding-3-small", input: texts }),
      });
      if (!res.ok) throw new Error(`OpenAI embeddings HTTP ${res.status}`);
      const json = (await res.json()) as { data: { embedding: number[] }[] };
      return json.data.map((d) => d.embedding);
    },
  };
}

function mistral(): Provider {
  return {
    name: "mistral",
    model: "mistral-embed",
    microUsdPer1k: 100,
    async embed(texts) {
      const res = await fetch("https://api.mistral.ai/v1/embeddings", {
        method: "POST",
        headers: { Authorization: `Bearer ${env().MISTRAL_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "mistral-embed", input: texts }),
      });
      if (!res.ok) throw new Error(`Mistral embeddings HTTP ${res.status}`);
      const json = (await res.json()) as { data: { embedding: number[] }[] };
      return json.data.map((d) => d.embedding);
    },
  };
}

export function embeddingProvider(): Provider | null {
  const e = env();
  if (e.EMBEDDINGS_PROVIDER === "openai" && e.OPENAI_API_KEY) return openai();
  if (e.EMBEDDINGS_PROVIDER === "mistral" && e.MISTRAL_API_KEY) return mistral();
  return null;
}

export async function monthlyAiSpendMicroUsd(): Promise<number> {
  const rows = await db()<{ total: string | null }[]>`
    SELECT sum(cost_micro_usd)::text AS total FROM ai_usage WHERE created_at >= date_trunc('month', now())`;
  return Number(rows[0]?.total ?? 0);
}

export async function withinAiBudget(): Promise<boolean> {
  const budget = env().AI_MONTHLY_BUDGET_USD * 1_000_000;
  if (budget <= 0) return false;
  return (await monthlyAiSpendMicroUsd()) < budget;
}

const approxTokens = (s: string) => Math.ceil(s.length / 4);

async function track(p: Provider, op: string, texts: string[]) {
  const units = texts.reduce((n, t) => n + approxTokens(t), 0);
  await db()`INSERT INTO ai_usage (provider, model, operation, units, cost_micro_usd)
    VALUES (${p.name}, ${p.model}, ${op}, ${units}, ${Math.ceil((units / 1000) * p.microUsdPer1k)})`;
}

export const toVectorLiteral = (v: number[]) => `[${v.map((x) => x.toFixed(6)).join(",")}]`;

/** Embedding d'une requête, avec cache. Renvoie null si indisponible ou hors budget. */
export async function embedQuery(text: string): Promise<{ provider: string; model: string; vector: string } | null> {
  const p = embeddingProvider();
  if (!p) return null;
  const h = sha256(text.toLowerCase().trim());
  const cached = await db()<{ embedding: string }[]>`
    SELECT embedding::text FROM embedding_cache WHERE provider = ${p.name} AND model = ${p.model} AND text_hash = ${h}`;
  if (cached[0]) return { provider: p.name, model: p.model, vector: cached[0].embedding };
  if (!(await withinAiBudget())) return null;
  try {
    const [vec] = await p.embed([text]);
    await track(p, "query", [text]);
    const lit = toVectorLiteral(vec);
    await db()`INSERT INTO embedding_cache (provider, model, text_hash, embedding)
      VALUES (${p.name}, ${p.model}, ${h}, ${lit}::vector) ON CONFLICT DO NOTHING`;
    return { provider: p.name, model: p.model, vector: lit };
  } catch (e) {
    console.error("[embeddings] requête", e);
    return null;
  }
}

/** Calcule les embeddings manquants ou périmés du catalogue, par lots. */
export async function embedPendingRefs(limit = 64): Promise<{ embedded: number; skipped: string | null }> {
  const p = embeddingProvider();
  if (!p) return { embedded: 0, skipped: "Aucun fournisseur d'embeddings configuré." };
  if (!(await withinAiBudget())) return { embedded: 0, skipped: "Budget IA mensuel atteint ou nul." };
  const rows = await db()<{ id: string; doc: string }[]>`
    SELECT r.id, left(r.title || '. ' || r.description || '. ' || r.search_text, 2000) AS doc
    FROM refs r
    LEFT JOIN ref_embeddings e ON e.ref_id = r.id AND e.provider = ${p.name} AND e.model = ${p.model}
    WHERE r.moderation_status = 'published'
      AND (e.ref_id IS NULL OR e.content_hash <> md5(left(r.title || '. ' || r.description || '. ' || r.search_text, 2000)))
    LIMIT ${limit}`;
  if (!rows.length) return { embedded: 0, skipped: null };
  const vectors = await p.embed(rows.map((r) => r.doc));
  await track(p, "index", rows.map((r) => r.doc));
  for (let i = 0; i < rows.length; i++) {
    await db()`INSERT INTO ref_embeddings (ref_id, provider, model, content_hash, embedding)
      VALUES (${rows[i].id}, ${p.name}, ${p.model}, md5(${rows[i].doc}), ${toVectorLiteral(vectors[i])}::vector)
      ON CONFLICT (ref_id, provider, model) DO UPDATE SET embedding = EXCLUDED.embedding, content_hash = EXCLUDED.content_hash, created_at = now()`;
  }
  return { embedded: rows.length, skipped: null };
}
