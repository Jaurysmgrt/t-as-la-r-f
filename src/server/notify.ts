import { db } from "./db";
import { sendMail } from "./mail";

const BASE = () => process.env.APP_URL ?? "https://tas-la-ref.vercel.app";

/**
 * Exposé des motifs (DSA, art. 17) : quand une décision de modération touche un utilisateur,
 * on lui dit ce qui a été décidé, pourquoi, et comment contester.
 */
export async function notifyDecision(userId: string, what: string, reason: string) {
  const [u] = await db()<{ email: string; username: string }[]>`SELECT email, username FROM users WHERE id = ${userId}`;
  if (!u) return;
  const body = [
    `Bonjour ${u.username},`,
    "",
    `Décision de l'équipe de modération de Trouve ta ref : ${what}.`,
    `Motif : ${reason || "non-respect des conditions d'utilisation"}.`,
    `Règles concernées : ${BASE()}/conditions#interdit`,
    "",
    `Tu peux contester cette décision en répondant via ${BASE()}/contact?sujet=signalement : une autre personne la réexaminera.`,
    "Tu peux aussi saisir un organe de règlement extrajudiciaire agréé ou un tribunal.",
  ].join("\n");
  await sendMail(u.email, "Décision de modération sur ton compte", body);
}
