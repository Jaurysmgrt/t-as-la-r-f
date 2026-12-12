"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { audit } from "@/server/audit";
import { AuthError, assertUser, destroySession, hashPassword, validatePassword, verifyPassword } from "@/server/auth";
import { db } from "@/server/db";
import { deleteMedia, ingestMedia, MediaError } from "@/server/media/process";
import type { ActionResult } from "./result";

export type FormState = ActionResult | null;

const profileSchema = z.object({
  display_name: z.string().trim().max(50, "50 caractères maximum.").optional().default(""),
  bio: z.string().trim().max(280, "280 caractères maximum.").optional().default(""),
  save_history: z.string().optional(),
  public_favorites: z.string().optional(),
});

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  try {
    const u = await assertUser();
    const p = profileSchema.safeParse(Object.fromEntries(form));
    if (!p.success) return { ok: false, error: p.error.issues[0].message };
    const prefs = { save_history: p.data.save_history === "on", public_favorites: p.data.public_favorites === "on" };
    await db()`UPDATE users SET display_name = ${p.data.display_name || null}, bio = ${p.data.bio || null},
      preferences = preferences || ${db().json(prefs)}, updated_at = now() WHERE id = ${u.id}`;
    if (!prefs.save_history) await db()`DELETE FROM search_history WHERE user_id = ${u.id}`;
    const avatar = form.get("avatar");
    if (avatar instanceof File && avatar.size > 0) {
      if (avatar.size > 3 * 1024 * 1024) return { ok: false, error: "Avatar trop lourd (3 Mo maximum)." };
      const r = await ingestMedia(Buffer.from(await avatar.arrayBuffer()), { createdBy: u.id, visibility: "public", runOcr: false });
      const [old] = await db()<{ avatar_media_id: string | null }[]>`SELECT avatar_media_id FROM users WHERE id = ${u.id}`;
      await db()`UPDATE users SET avatar_media_id = ${r.id} WHERE id = ${u.id}`;
      if (old?.avatar_media_id && old.avatar_media_id !== r.id) await deleteMedia(old.avatar_media_id);
    }
    revalidatePath("/moi");
    return { ok: true, message: "Profil enregistré." };
  } catch (e) {
    if (e instanceof AuthError || e instanceof MediaError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "L'enregistrement a échoué. Réessaie." };
  }
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const u = await assertUser().catch(() => null);
  if (!u) return { ok: false, error: "Connecte-toi d'abord." };
  const [row] = await db()<{ password_hash: string }[]>`SELECT password_hash FROM users WHERE id = ${u.id}`;
  if (!(await verifyPassword(row.password_hash, String(form.get("current") ?? "")))) return { ok: false, error: "Mot de passe actuel incorrect." };
  const next = String(form.get("next") ?? "");
  const err = validatePassword(next);
  if (err) return { ok: false, error: err };
  await db()`UPDATE users SET password_hash = ${await hashPassword(next)}, updated_at = now() WHERE id = ${u.id}`;
  await db()`DELETE FROM sessions WHERE user_id = ${u.id} AND id <> ${u.sessionId}`;
  await audit(u.id, "auth.password_changed");
  return { ok: true, message: "Mot de passe modifié. Tes autres appareils ont été déconnectés." };
}

/** Suppression définitive du compte et des données personnelles associées (RGPD, art. 17). */
export async function deleteAccount(_: FormState, form: FormData): Promise<FormState> {
  const u = await assertUser().catch(() => null);
  if (!u) return { ok: false, error: "Connecte-toi d'abord." };
  const [row] = await db()<{ password_hash: string; avatar_media_id: string | null }[]>`SELECT password_hash, avatar_media_id FROM users WHERE id = ${u.id}`;
  if (!(await verifyPassword(row.password_hash, String(form.get("password") ?? "")))) return { ok: false, error: "Mot de passe incorrect." };
  if (String(form.get("confirm") ?? "") !== "SUPPRIMER") return { ok: false, error: "Tape SUPPRIMER pour confirmer." };
  if (u.role === "admin") {
    const [{ n }] = await db()<{ n: number }[]>`SELECT count(*)::int AS n FROM users WHERE role = 'admin' AND status = 'active'`;
    if (n <= 1) return { ok: false, error: "Tu es le dernier administrateur. Nomme quelqu'un d'autre avant de supprimer ton compte." };
  }
  await audit(null, "account.deleted", { type: "user", id: u.id });
  await db().begin(async (tx) => {
    await tx`UPDATE contributions SET user_id = NULL WHERE user_id = ${u.id}`;
    await tx`DELETE FROM users WHERE id = ${u.id}`; // favoris, collections, sessions, historique : supprimés en cascade
  });
  if (row.avatar_media_id) await deleteMedia(row.avatar_media_id);
  await destroySession();
  redirect("/?compte-supprime=1");
}
