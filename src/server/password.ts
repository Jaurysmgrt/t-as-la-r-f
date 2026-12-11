import { hash, verify } from "@node-rs/argon2";

/** Argon2id avec les paramètres recommandés par l'OWASP (19 Mio, 2 itérations). */
export async function hashPassword(pw: string) {
  return hash(pw, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
}

export async function verifyPassword(hashValue: string, pw: string) {
  try {
    return await verify(hashValue, pw);
  } catch {
    return false;
  }
}

export function validatePassword(pw: string): string | null {
  if (pw.length < 10) return "Au moins 10 caractères.";
  if (pw.length > 200) return "200 caractères maximum.";
  if (/^(.)\1+$/.test(pw)) return "Ce mot de passe est trop simple.";
  return null;
}
