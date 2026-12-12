"use server";

import { z } from "zod";
import { AuthError, assertUser } from "@/server/auth";
import { getSetting } from "@/server/ads";
import { db } from "@/server/db";
import { ingestMedia, MediaError } from "@/server/media/process";
import { search } from "@/server/search/engine";
import { rateLimit } from "@/server/security";
import type { ActionResult } from "./result";

export type FormState = ActionResult<{ duplicate?: { slug: string; title: string } }> | null;

const list = (s: string | undefined) =>
  (s ?? "")
    .split(/\n|;/)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 20);

const schema = z.object({
  title: z.string().trim().min(2, "Donne un nom ou une réplique.").max(120),
  description: z.string().trim().min(10, "Décris la référence en une ou deux phrases.").max(1500),
  quotes: z.string().max(2000).optional(),
  aliases: z.string().max(2000).optional(),
  keywords: z.string().max(2000).optional(),
  origin: z.string().trim().max(200).optional(),
  source_url: z.string().trim().url("Lien de source invalide.").max(500).optional().or(z.literal("")),
  era: z.string().regex(/^(\d{4})?$/, "Année sur 4 chiffres.").optional(),
  language: z.enum(["fr", "en", "multi", "pt", "ja"]).default("fr"),
  media_type: z.enum(["image", "gif", "video", "text"]).default("image"),
  rights: z.enum(["own", "link", "licensed"], { message: "Indique d'où vient le média." }),
  target_ref: z.string().optional(),
});

export async function submitContribution(_: FormState, form: FormData): Promise<FormState> {
  try {
    const u = await assertUser();
    if (!(await getSetting("contributions_open", true))) return { ok: false, error: "Les propositions sont temporairement fermées." };
    if (!(await rateLimit(`contrib:${u.id}`, 15, 86400))) return { ok: false, error: "Tu as atteint la limite de 15 propositions par jour. Merci pour ton enthousiasme !" };
    const parsed = schema.safeParse(Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")));
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message;
      return { ok: false, error: "Vérifie les champs indiqués.", fields };
    }
    const d = parsed.data;

    let mediaId: string | null = null;
    let nearRef: { slug: string; title: string } | undefined;
    const file = form.get("media");
    if (file instanceof File && file.size > 0) {
      if (d.rights === "link") return { ok: false, error: "Tu as indiqué un simple lien : retire le fichier, ou précise que tu as les droits." };
      const r = await ingestMedia(Buffer.from(await file.arrayBuffer()), { createdBy: u.id, visibility: "private" });
      mediaId = r.id;
      const near = r.duplicateOf ? [r.duplicateOf] : r.nearDuplicates.map((n) => n.id);
      if (near.length) {
        const [ref] = await db()<{ slug: string; title: string }[]>`
          SELECT slug, title FROM refs WHERE primary_media_id = ANY(${near}::uuid[]) AND moderation_status = 'published' LIMIT 1`;
        nearRef = ref;
      }
    }

    // Doublon probable par le texte
    if (!nearRef && !d.target_ref) {
      const s = await search(d.title, {}, 1, 3);
      if (s.confidence === "high" && s.hits[0]) nearRef = { slug: s.hits[0].slug, title: s.hits[0].title };
    }

    const payload = {
      title: d.title,
      description: d.description,
      quotes: list(d.quotes),
      aliases: list(d.aliases),
      keywords: list(d.keywords),
      origin: d.origin || null,
      source_url: d.source_url || null,
      era: d.era ? Number(d.era) : null,
      language: d.language,
      media_type: mediaId ? d.media_type : d.source_url ? d.media_type : "text",
      rights: d.rights,
    };
    let targetId: string | null = null;
    if (d.target_ref) {
      const [t] = await db()<{ id: string }[]>`SELECT id FROM refs WHERE slug = ${d.target_ref}`;
      targetId = t?.id ?? null;
    }
    const dup = nearRef ? (await db()<{ id: string }[]>`SELECT id FROM refs WHERE slug = ${nearRef.slug}`)[0]?.id ?? null : null;
    await db()`INSERT INTO contributions (user_id, kind, ref_id, media_id, payload, duplicate_of)
      VALUES (${u.id}, ${targetId ? "edit_ref" : "new_ref"}, ${targetId}, ${mediaId}, ${db().json(payload)}, ${dup})`;
    return {
      ok: true,
      message: nearRef
        ? `Proposition envoyée. Elle ressemble à « ${nearRef.title} » : l'équipe vérifiera s'il s'agit d'une variante.`
        : "Proposition envoyée. Tu seras prévenu dans « Mes contributions » dès qu'elle est examinée.",
      data: { duplicate: nearRef },
    };
  } catch (e) {
    if (e instanceof AuthError || e instanceof MediaError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "L'envoi a échoué. Réessaie dans un instant." };
  }
}
