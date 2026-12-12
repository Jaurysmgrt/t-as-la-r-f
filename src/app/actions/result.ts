/** Format de retour commun des actions serveur, pour afficher un retour clair à l'utilisateur. */
export type ActionResult<T = unknown> = { ok: true; message?: string; data?: T } | { ok: false; error: string; fields?: Record<string, string> };

export const fail = (error: string, fields?: Record<string, string>): ActionResult<never> => ({ ok: false, error, fields });
