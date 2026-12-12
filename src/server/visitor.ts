import "server-only";
import { headers } from "next/headers";
import { visitorHash } from "./security";

/** Identifiant anonyme du jour (non réversible, change chaque jour). */
export async function currentVisitor(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null;
  return visitorHash(ip, h.get("user-agent"));
}
