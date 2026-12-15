import type { MetadataRoute } from "next";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.APP_URL ?? "http://localhost:3000";
  const refs = await db()<{ slug: string; updated_at: Date }[]>`SELECT slug, updated_at FROM refs WHERE moderation_status = 'published' ORDER BY updated_at DESC LIMIT 45000`;
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/explorer` },
    { url: `${base}/tendances` },
    { url: `${base}/epoques` },
    ...["a-propos", "conditions", "confidentialite", "cookies", "mentions-legales", "contact", "droits"].map((p) => ({ url: `${base}/${p}`, changeFrequency: "yearly" as const, priority: 0.2 })),
    ...refs.map((r) => ({ url: `${base}/ref/${r.slug}`, lastModified: r.updated_at })),
  ];
}
