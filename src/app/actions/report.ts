"use server";

import { z } from "zod";
import { currentUser, requestMeta } from "@/server/auth";
import { db } from "@/server/db";
import { rateLimit } from "@/server/security";
import { fail, type ActionResult } from "./result";

const schema = z.object({
  targetType: z.enum(["ref", "user", "collection"]),
  targetId: z.string().uuid(),
  reason: z.enum(["copyright", "sensitive", "harassment", "illegal", "dangerous", "misleading", "wrong_info", "duplicate", "other"]),
  details: z.string().trim().max(2000).optional().default(""),
  contactEmail: z.string().trim().email("Adresse e-mail invalide.").max(200).optional().or(z.literal("")),
});

/** Signalement : ouvert à tous (y compris ayants droit sans compte), limité en fréquence. */
export async function submitReport(input: z.input<typeof schema>): Promise<ActionResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const meta = await requestMeta();
  if (!(await rateLimit(`report:${meta.ipHash ?? "anon"}`, 10, 3600))) return fail("Trop de signalements envoyés. Réessaie dans une heure.");
  if (parsed.data.reason === "copyright" && !parsed.data.contactEmail && !(await currentUser())) {
    return fail("Pour une demande de retrait au titre du droit d'auteur, indique une adresse e-mail pour qu'on puisse te répondre.");
  }
  const u = await currentUser();
  await db()`INSERT INTO reports (reporter_id, target_type, target_id, reason, details, contact_email)
    VALUES (${u?.id ?? null}, ${parsed.data.targetType}, ${parsed.data.targetId}, ${parsed.data.reason},
      ${parsed.data.details || null}, ${parsed.data.contactEmail || u?.email || null})`;
  return { ok: true, message: "Signalement envoyé. L'équipe de modération va l'examiner." };
}
