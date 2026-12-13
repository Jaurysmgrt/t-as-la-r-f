/**
 * Code d'accès du site privé (variable SITE_ACCESS_CODE). Sans cette variable, le site est ouvert.
 * Le cookie contient une empreinte HMAC du code, jamais le code lui-même ; changer le code
 * ou APP_SECRET déconnecte tout le monde. Web Crypto : utilisable dans le proxy comme dans les routes.
 */
export const GATE_COOKIE = "tlr_acces";

export async function gateToken(code: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`acces:${code.trim().toLowerCase()}`));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function sameString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
