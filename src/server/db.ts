import postgres from "postgres";
import { env } from "./env";

type Sql = ReturnType<typeof postgres>;

const globalForDb = globalThis as unknown as { __tlrSql?: Sql };

/** Client PostgreSQL partagé (une seule instance, même en rechargement à chaud). */
export function db(): Sql {
  if (!globalForDb.__tlrSql) {
    globalForDb.__tlrSql = postgres(env().DATABASE_URL, {
      max: Number(process.env.DB_POOL_MAX ?? 10),
      idle_timeout: 20,
      // Le pooler en mode transaction (port 6543) ne gère pas les requêtes préparées ; le mode session (5432) oui
      prepare: !/:6543\//.test(process.env.DATABASE_URL ?? ""),
      onnotice: () => {},
    });
  }
  return globalForDb.__tlrSql;
}

export type { Sql };
