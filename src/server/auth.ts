import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import { env, isProd } from "./env";
import { can, type Permission, type Role } from "./permissions";
import { ipHash, randomToken, sha256 } from "./security";
import { sendMail } from "./mail";
import { audit } from "./audit";

export const SESSION_COOKIE = "tlr_session";
const SESSION_DAYS = 30;

export interface SessionUser {
  id: string;
  email: string;
  username: string;
  displayName: string | null;
  role: Role;
  status: "active" | "suspended" | "deleted";
  emailVerified: boolean;
  totpEnabled: boolean;
  avatarMediaId: string | null;
  sessionId: string;
  studioVerified: boolean;
}

export { hashPassword, verifyPassword, validatePassword } from "./password";

export async function requestMeta() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null;
  return { ip, ua: h.get("user-agent"), ipHash: ipHash(ip) };
}

export async function createSession(userId: string) {
  const token = randomToken(32);
  const meta = await requestMeta();
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await db()`INSERT INTO sessions (id, user_id, expires_at, user_agent, ip_hash)
    VALUES (${sha256(token)}, ${userId}, ${expires}, ${meta.ua?.slice(0, 300) ?? null}, ${meta.ipHash})`;
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProd(),
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db()`DELETE FROM sessions WHERE id = ${sha256(token)}`;
  jar.delete(SESSION_COOKIE);
}

/** Utilisateur courant (mis en cache pour la durée de la requête). */
export const currentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await db()<
    {
      id: string; email: string; username: string; display_name: string | null; role: Role;
      status: SessionUser["status"]; email_verified_at: Date | null; totp_enabled_at: Date | null;
      avatar_media_id: string | null; session_id: string; studio_verified_at: Date | null; last_seen_at: Date;
    }[]
  >`SELECT u.id, u.email, u.username, u.display_name, u.role, u.status, u.email_verified_at, u.totp_enabled_at,
           u.avatar_media_id, s.id AS session_id, s.studio_verified_at, s.last_seen_at
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.id = ${sha256(token)} AND s.expires_at > now()`;
  const r = rows[0];
  if (!r || r.status === "deleted") return null;
  if (Date.now() - new Date(r.last_seen_at).getTime() > 3600_000) {
    await db()`UPDATE sessions SET last_seen_at = now() WHERE id = ${r.session_id}`;
  }
  const studioFresh = !!r.studio_verified_at && Date.now() - new Date(r.studio_verified_at).getTime() < 12 * 3600_000;
  return {
    id: r.id,
    email: r.email,
    username: r.username,
    displayName: r.display_name,
    role: r.role,
    status: r.status,
    emailVerified: !!r.email_verified_at,
    totpEnabled: !!r.totp_enabled_at,
    avatarMediaId: r.avatar_media_id,
    sessionId: r.session_id,
    studioVerified: studioFresh,
  };
});

export async function requireUser(next = "/"): Promise<SessionUser> {
  const u = await currentUser();
  if (!u) redirect(`/connexion?suite=${encodeURIComponent(next)}`);
  return u;
}

/** Utilisé par les actions serveur : lève une erreur au lieu de rediriger. */
export async function assertUser(): Promise<SessionUser> {
  const u = await currentUser();
  if (!u) throw new AuthError("Connecte-toi pour continuer.");
  if (u.status !== "active") throw new AuthError("Ce compte est suspendu.");
  return u;
}

export async function assertPermission(perm: Permission): Promise<SessionUser> {
  const u = await assertUser();
  if (!can(u.role, perm)) throw new AuthError("Tu n'as pas les droits pour cette action.");
  if (perm !== "contrib.submit" && studioNeeds2fa(u)) throw new AuthError("Double authentification requise pour le studio.");
  return u;
}

export function studioNeeds2fa(u: SessionUser): boolean {
  return env().STUDIO_REQUIRE_2FA === "true" && !(u.totpEnabled && u.studioVerified);
}

export class AuthError extends Error {}

// ───── Inscription, vérification, réinitialisation ─────

export async function createEmailToken(userId: string, kind: "verify" | "reset") {
  const token = randomToken(32);
  const ttl = kind === "verify" ? 48 * 3600_000 : 3600_000;
  await db()`INSERT INTO email_tokens (user_id, kind, token_hash, expires_at)
    VALUES (${userId}, ${kind}, ${sha256(token)}, ${new Date(Date.now() + ttl)})`;
  return token;
}

export async function consumeEmailToken(token: string, kind: "verify" | "reset"): Promise<string | null> {
  const rows = await db()<{ user_id: string }[]>`
    UPDATE email_tokens SET used_at = now()
    WHERE token_hash = ${sha256(token)} AND kind = ${kind} AND used_at IS NULL AND expires_at > now()
    RETURNING user_id`;
  return rows[0]?.user_id ?? null;
}

export async function sendVerificationEmail(userId: string, email: string) {
  const token = await createEmailToken(userId, "verify");
  await sendMail(
    email,
    "Confirme ton adresse — T'as la ref ?",
    `Salut !\n\nConfirme ton adresse en ouvrant ce lien (valable 48 h) :\n${env().APP_URL}/compte/verifier?jeton=${token}\n\nSi tu n'as rien demandé, ignore ce message.`,
  );
}

export async function sendResetEmail(email: string) {
  const rows = await db()<{ id: string }[]>`SELECT id FROM users WHERE email = ${email} AND status = 'active'`;
  if (!rows[0]) return; // pas d'énumération des comptes
  const token = await createEmailToken(rows[0].id, "reset");
  await sendMail(
    email,
    "Nouveau mot de passe — T'as la ref ?",
    `Pour choisir un nouveau mot de passe, ouvre ce lien (valable 1 h) :\n${env().APP_URL}/mot-de-passe/nouveau?jeton=${token}\n\nSi tu n'as rien demandé, ignore ce message : ton mot de passe actuel reste valable.`,
  );
  await audit(rows[0].id, "auth.reset_requested");
}
