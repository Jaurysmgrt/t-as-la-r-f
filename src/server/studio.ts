import "server-only";
import { redirect } from "next/navigation";
import { currentUser, studioNeeds2fa, type SessionUser } from "./auth";
import { can, type Permission } from "./permissions";

/** Garde des pages du studio : rôle requis + double authentification si exigée. */
export async function requireStudio(perm: Permission = "studio.access", path = "/studio"): Promise<SessionUser> {
  const u = await currentUser();
  if (!u) redirect(`/connexion?suite=${encodeURIComponent(path)}`);
  if (u.status !== "active" || !can(u.role, "studio.access")) redirect("/");
  if (studioNeeds2fa(u) && path !== "/studio/securite") redirect("/studio/securite");
  if (!can(u.role, perm)) redirect("/studio?refuse=1");
  return u;
}
