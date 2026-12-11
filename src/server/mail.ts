import { db } from "./db";
import { env } from "./env";

/**
 * Envoi d'e-mails. Sans fournisseur configuré (offre gratuite), les messages
 * sont conservés dans la boîte d'envoi, consultable dans le studio.
 */
export async function sendMail(to: string, subject: string, body: string) {
  const e = env();
  if (e.MAIL_DRIVER === "resend" && e.RESEND_API_KEY && e.MAIL_FROM) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${e.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: e.MAIL_FROM, to, subject, text: body }),
      });
      const ok = res.ok;
      await db()`INSERT INTO outbox_emails (to_email, subject, body, status, error)
        VALUES (${to}, ${subject}, ${body}, ${ok ? "sent" : "failed"}, ${ok ? null : `HTTP ${res.status}`})`;
      return ok;
    } catch (err) {
      await db()`INSERT INTO outbox_emails (to_email, subject, body, status, error)
        VALUES (${to}, ${subject}, ${body}, 'failed', ${String(err)})`;
      return false;
    }
  }
  await db()`INSERT INTO outbox_emails (to_email, subject, body, status) VALUES (${to}, ${subject}, ${body}, 'logged')`;
  if (e.NODE_ENV !== "production") console.info(`[mail] ${to} — ${subject}\n${body}`);
  return true;
}
