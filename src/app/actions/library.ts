"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AuthError, assertUser } from "@/server/auth";
import { db } from "@/server/db";
import { randomToken, rateLimit } from "@/server/security";
import { slugify } from "@/server/search/text";
import { fail, type ActionResult } from "./result";

async function guard<R extends ActionResult<unknown>>(fn: () => Promise<R>): Promise<R | ActionResult<never>> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof AuthError) return fail(e.message);
    console.error("[action]", e);
    return fail("Ça n'a pas marché. Réessaie dans un instant.");
  }
}

export async function toggleFavorite(refId: string): Promise<ActionResult<{ favorite: boolean }>> {
  return guard(async () => {
    const u = await assertUser();
    if (!z.string().uuid().safeParse(refId).success) return fail("Référence inconnue.");
    const del = await db()`DELETE FROM favorites WHERE user_id = ${u.id} AND ref_id = ${refId} RETURNING ref_id`;
    if (del.length) {
      revalidatePath("/moi");
      return { ok: true, message: "Retirée des favoris", data: { favorite: false } };
    }
    await db()`INSERT INTO favorites (user_id, ref_id) SELECT ${u.id}, id FROM refs WHERE id = ${refId} AND moderation_status = 'published' ON CONFLICT DO NOTHING`;
    await db()`INSERT INTO events (kind, ref_id, user_id) VALUES ('favorite', ${refId}, ${u.id})`;
    revalidatePath("/moi");
    return { ok: true, message: "Ajoutée aux favoris", data: { favorite: true } };
  });
}

export async function myCollections(): Promise<ActionResult<{ id: string; title: string; has: boolean }[]>> {
  return guard(async () => {
    const u = await assertUser();
    const rows = await db()<{ id: string; title: string }[]>`SELECT id, title FROM collections WHERE owner_id = ${u.id} ORDER BY updated_at DESC`;
    return { ok: true, data: rows.map((r) => ({ ...r, has: false })) };
  });
}

export async function collectionsFor(refId: string): Promise<ActionResult<{ id: string; title: string; has: boolean }[]>> {
  return guard(async () => {
    const u = await assertUser();
    const rows = await db()<{ id: string; title: string; has: boolean }[]>`
      SELECT c.id, c.title, EXISTS (SELECT 1 FROM collection_items i WHERE i.collection_id = c.id AND i.ref_id = ${refId}) AS has
      FROM collections c WHERE c.owner_id = ${u.id} ORDER BY c.updated_at DESC`;
    return { ok: true, data: rows };
  });
}

const collectionSchema = z.object({
  title: z.string().trim().min(1, "Donne un nom à ta collection.").max(80, "80 caractères maximum."),
  description: z.string().trim().max(500).optional().default(""),
  visibility: z.enum(["private", "unlisted", "public"]).default("private"),
});

export async function createCollection(input: { title: string; description?: string; visibility?: string; refId?: string }): Promise<ActionResult<{ id: string }>> {
  return guard(async () => {
    const u = await assertUser();
    const parsed = collectionSchema.safeParse(input);
    if (!parsed.success) return fail(parsed.error.issues[0].message);
    if (!(await rateLimit(`coll:${u.id}`, 30, 3600))) return fail("Tu as créé beaucoup de collections d'un coup. Attends un peu.");
    const base = slugify(parsed.data.title);
    let slug = base;
    for (let i = 2; ; i++) {
      const [x] = await db()`SELECT 1 FROM collections WHERE owner_id = ${u.id} AND slug = ${slug}`;
      if (!x) break;
      slug = `${base}-${i}`;
    }
    const [c] = await db()<{ id: string }[]>`
      INSERT INTO collections (owner_id, slug, title, description, visibility, share_token)
      VALUES (${u.id}, ${slug}, ${parsed.data.title}, ${parsed.data.description || null}, ${parsed.data.visibility}, ${randomToken(12)})
      RETURNING id`;
    if (input.refId) await addToCollection(c.id, input.refId);
    revalidatePath("/moi");
    return { ok: true, message: "Collection créée", data: { id: c.id } };
  });
}

export async function updateCollection(id: string, input: { title: string; description?: string; visibility?: string; coverRefId?: string | null }): Promise<ActionResult> {
  return guard(async () => {
    const u = await assertUser();
    const parsed = collectionSchema.safeParse(input);
    if (!parsed.success) return fail(parsed.error.issues[0].message);
    const r = await db()`UPDATE collections SET title = ${parsed.data.title}, description = ${parsed.data.description || null},
      visibility = ${parsed.data.visibility}, cover_ref_id = coalesce(${input.coverRefId ?? null}::uuid, cover_ref_id), updated_at = now()
      WHERE id = ${id} AND owner_id = ${u.id} RETURNING id`;
    if (!r.length) return fail("Collection introuvable.");
    revalidatePath(`/moi/collections/${id}`);
    revalidatePath(`/collections/${id}`);
    return { ok: true, message: "Collection enregistrée" };
  });
}

export async function deleteCollection(id: string): Promise<ActionResult> {
  return guard(async () => {
    const u = await assertUser();
    const r = await db()`DELETE FROM collections WHERE id = ${id} AND owner_id = ${u.id} RETURNING id`;
    if (!r.length) return fail("Collection introuvable.");
    revalidatePath("/moi");
    return { ok: true, message: "Collection supprimée" };
  });
}

export async function addToCollection(collectionId: string, refId: string): Promise<ActionResult<{ added: boolean }>> {
  return guard(async () => {
    const u = await assertUser();
    const [own] = await db()`SELECT 1 FROM collections WHERE id = ${collectionId} AND owner_id = ${u.id}`;
    if (!own) return fail("Collection introuvable.");
    const del = await db()`DELETE FROM collection_items WHERE collection_id = ${collectionId} AND ref_id = ${refId} RETURNING ref_id`;
    if (del.length) {
      revalidatePath(`/moi/collections/${collectionId}`);
      return { ok: true, message: "Retirée de la collection", data: { added: false } };
    }
    await db()`INSERT INTO collection_items (collection_id, ref_id, position)
      SELECT ${collectionId}, id, coalesce((SELECT max(position) + 1 FROM collection_items WHERE collection_id = ${collectionId}), 0)
      FROM refs WHERE id = ${refId} AND moderation_status = 'published' ON CONFLICT DO NOTHING`;
    await db()`UPDATE collections SET updated_at = now(), cover_ref_id = coalesce(cover_ref_id, ${refId}) WHERE id = ${collectionId}`;
    await db()`INSERT INTO events (kind, ref_id, user_id) VALUES ('collect', ${refId}, ${u.id})`;
    revalidatePath(`/moi/collections/${collectionId}`);
    return { ok: true, message: "Ajoutée à la collection", data: { added: true } };
  });
}

export async function reorderCollection(collectionId: string, refIds: string[]): Promise<ActionResult> {
  return guard(async () => {
    const u = await assertUser();
    const [own] = await db()`SELECT 1 FROM collections WHERE id = ${collectionId} AND owner_id = ${u.id}`;
    if (!own) return fail("Collection introuvable.");
    await db().begin(async (tx) => {
      for (const [i, id] of refIds.slice(0, 500).entries()) {
        await tx`UPDATE collection_items SET position = ${i} WHERE collection_id = ${collectionId} AND ref_id = ${id}`;
      }
    });
    revalidatePath(`/moi/collections/${collectionId}`);
    return { ok: true, message: "Ordre enregistré" };
  });
}

export async function clearSearchHistory(): Promise<ActionResult> {
  return guard(async () => {
    const u = await assertUser();
    await db()`DELETE FROM search_history WHERE user_id = ${u.id}`;
    revalidatePath("/moi");
    return { ok: true, message: "Historique effacé" };
  });
}
