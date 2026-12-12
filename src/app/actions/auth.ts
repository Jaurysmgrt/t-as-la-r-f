"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { audit } from "@/server/audit";
import {
  consumeEmailToken,
  createSession,
  currentUser,
  destroySession,
  hashPassword,
  requestMeta,
  sendResetEmail,
  sendVerificationEmail,
  validatePassword,
  verifyPassword,
} from "@/server/auth";
import { db } from "@/server/db";
import { rateLimit } from "@/server/security";
import type { ActionResult } from "./result";

export type FormState = ActionResult | null;

const safeNext = (s: FormDataEntryValue | null) => {
  const v = String(s ?? "/");
  return v.startsWith("/") && !v.startsWith("//") ? v : "/";
};

const signupSchema = z.object({
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide.").max(200),
  username: z.string().trim().regex(/^[a-zA-Z0-9_.-]{3,30}$/, "3 à 30 caractères : lettres, chiffres, point, tiret ou tiret bas."),
  password: z.string(),
  terms: z.literal("on", { message: "Accepte les conditions pour créer ton compte." }),
});

export async function signup(_: FormState, form: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message;
    return { ok: false, error: "Vérifie les champs en rouge.", fields };
  }
  const pwErr = validatePassword(parsed.data.password);
  if (pwErr) return { ok: false, error: "Vérifie les champs en rouge.", fields: { password: pwErr } };
  const meta = await requestMeta();
  if (!(await rateLimit(`signup:${meta.ipHash}`, 5, 3600))) return { ok: false, error: "Trop d'inscriptions depuis ce réseau. Réessaie dans une heure." };

  const [taken] = await db()<{ email: boolean; username: boolean }[]>`
    SELECT bool_or(email = ${parsed.data.email}) AS email, bool_or(username = ${parsed.data.username}) AS username
    FROM users WHERE email = ${parsed.data.email} OR username = ${parsed.data.username}`;
  if (taken?.username) return { ok: false, error: "Ce pseudo est déjà pris.", fields: { username: "Ce pseudo est déjà pris." } };
  if (taken?.email) {
    // Pas de révélation de l'existence du compte : même réponse, e-mail d'information au titulaire.
    await sendResetEmail(parsed.data.email);
    return { ok: true, message: "Vérifie ta boîte mail pour continuer." };
  }
  const [u] = await db()<{ id: string }[]>`
    INSERT INTO users (email, username, password_hash) VALUES (${parsed.data.email}, ${parsed.data.username}, ${await hashPassword(parsed.data.password)})
    RETURNING id`;
  await sendVerificationEmail(u.id, parsed.data.email);
  await audit(u.id, "auth.signup", undefined, {}, meta.ipHash);
  await createSession(u.id);
  redirect(`${safeNext(form.get("suite"))}${safeNext(form.get("suite")).includes("?") ? "&" : "?"}bienvenue=1`);
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const meta = await requestMeta();
  if (!(await rateLimit(`login:${meta.ipHash}`, 20, 900)) || !(await rateLimit(`login-acct:${email}`, 8, 900))) {
    return { ok: false, error: "Trop de tentatives. Attends 15 minutes ou réinitialise ton mot de passe." };
  }
  const [u] = await db()<{ id: string; password_hash: string; status: string }[]>`SELECT id, password_hash, status FROM users WHERE email = ${email}`;
  // Vérification même si le compte n'existe pas : temps de réponse constant
  const ok = await verifyPassword(u?.password_hash ?? "$argon2id$v=19$m=19456,t=2,p=1$c2FsdHNhbHRzYWx0$YWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWE", password);
  if (!u || !ok) {
    await audit(u?.id ?? null, "auth.login_failed", undefined, {}, meta.ipHash);
    return { ok: false, error: "E-mail ou mot de passe incorrect." };
  }
  if (u.status === "suspended") return { ok: false, error: "Ce compte est suspendu. Écris-nous si tu penses que c'est une erreur." };
  if (u.status === "deleted") return { ok: false, error: "E-mail ou mot de passe incorrect." };
  await createSession(u.id);
  await audit(u.id, "auth.login", undefined, {}, meta.ipHash);
  redirect(safeNext(form.get("suite")));
}

export async function logout() {
  const u = await currentUser();
  await destroySession();
  if (u) await audit(u.id, "auth.logout");
  redirect("/");
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const meta = await requestMeta();
  if (!(await rateLimit(`reset:${meta.ipHash}`, 5, 3600))) return { ok: false, error: "Trop de demandes. Réessaie dans une heure." };
  if (z.string().email().safeParse(email).success) await sendResetEmail(email);
  return { ok: true, message: "Si un compte existe avec cette adresse, un lien vient d'y être envoyé. Il expire dans une heure." };
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get("password") ?? "");
  const err = validatePassword(password);
  if (err) return { ok: false, error: err, fields: { password: err } };
  const userId = await consumeEmailToken(String(form.get("jeton") ?? ""), "reset");
  if (!userId) return { ok: false, error: "Ce lien a expiré ou a déjà servi. Demande-en un nouveau." };
  await db()`UPDATE users SET password_hash = ${await hashPassword(password)}, email_verified_at = coalesce(email_verified_at, now()), updated_at = now() WHERE id = ${userId}`;
  await db()`DELETE FROM sessions WHERE user_id = ${userId}`; // déconnecte partout
  await audit(userId, "auth.password_reset");
  await createSession(userId);
  redirect("/moi?mdp=1");
}

export async function resendVerification(): Promise<ActionResult> {
  const u = await currentUser();
  if (!u) return { ok: false, error: "Connecte-toi d'abord." };
  if (u.emailVerified) return { ok: true, message: "Ton adresse est déjà confirmée." };
  if (!(await rateLimit(`verify:${u.id}`, 3, 3600))) return { ok: false, error: "E-mail déjà renvoyé récemment. Regarde dans tes spams." };
  await sendVerificationEmail(u.id, u.email);
  return { ok: true, message: "E-mail de confirmation renvoyé." };
}
