"use server";

import { z } from "zod";
import { currentUser, requestMeta } from "@/server/auth";
import { db } from "@/server/db";
import { rateLimit } from "@/server/security";
import { fail, type ActionResult } from "./result";

const schema = z.object({
  topic: z.enum(["question", "donnees", "signalement", "autorite", "publicite", "autre"]),
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide.").max(200),
  message: z.string().trim().min(10, "Écris au moins quelques mots.").max(5000, "5 000 caractères maximum."),
  website: z.string().max(0).optional(),
});

/** Formulaire de contact : point de contact unique (LCEN, DSA art. 11-12) et exercice des droits RGPD. */
export async function sendContact(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message;
    return fail("Vérifie les champs en rouge.", fields);
  }
  const meta = await requestMeta();
  if (!(await rateLimit(`contact:${meta.ipHash ?? "anon"}`, 5, 3600))) return fail("Trop de messages envoyés. Réessaie dans une heure.");
  const u = await currentUser();
  await db()`INSERT INTO contact_messages (topic, email, message, user_id, ip_hash)
    VALUES (${parsed.data.topic}, ${parsed.data.email}, ${parsed.data.message}, ${u?.id ?? null}, ${meta.ipHash})`;
  return { ok: true, message: "Message envoyé. On te répond à l'adresse indiquée, en général sous quelques jours." };
}
