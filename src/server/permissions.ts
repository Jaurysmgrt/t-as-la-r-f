/** Rôles et permissions. Partagé client/serveur pour l'affichage, mais toujours vérifié côté serveur. */
export const ROLES = ["user", "contributor", "moderator", "editor", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = {
  "studio.access": ["moderator", "editor", "admin"],
  "moderation.review": ["moderator", "editor", "admin"],
  "reports.handle": ["moderator", "editor", "admin"],
  "users.view": ["moderator", "editor", "admin"],
  "users.suspend": ["moderator", "admin"],
  "users.roles": ["admin"],
  "catalog.edit": ["editor", "admin"],
  "catalog.delete": ["admin"],
  "editorial.manage": ["editor", "admin"],
  "trends.manage": ["editor", "admin"],
  "sources.manage": ["admin"],
  "automations.manage": ["admin"],
  "ads.manage": ["admin"],
  "settings.manage": ["admin"],
  "audit.view": ["admin"],
  "contrib.submit": ["user", "contributor", "moderator", "editor", "admin"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role | null | undefined, perm: Permission): boolean {
  if (!role) return false;
  return (PERMISSIONS[perm] as readonly Role[]).includes(role);
}

export const ROLE_LABELS: Record<Role, string> = {
  user: "Membre",
  contributor: "Contributeur",
  moderator: "Modération",
  editor: "Édition",
  admin: "Administration",
};
