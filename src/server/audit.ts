import { db } from "./db";

/** Journalise une action sensible. Ne lève jamais : l'audit ne doit pas casser l'action. */
export async function audit(
  actorId: string | null,
  action: string,
  target?: { type: string; id: string | number },
  data: Record<string, unknown> = {},
  ipHashValue: string | null = null,
) {
  try {
    await db()`INSERT INTO audit_log (actor_id, action, target_type, target_id, data, ip_hash)
      VALUES (${actorId}, ${action}, ${target?.type ?? null}, ${target ? String(target.id) : null}, ${db().json(data as never)}, ${ipHashValue})`;
  } catch (e) {
    console.error("[audit] échec", action, e);
  }
}

export async function raiseAlert(level: "info" | "warning" | "error", message: string, context: Record<string, unknown> = {}) {
  try {
    await db()`INSERT INTO alerts (level, message, context) VALUES (${level}, ${message}, ${db().json(context as never)})`;
  } catch (e) {
    console.error("[alert] échec", message, e);
  }
}
