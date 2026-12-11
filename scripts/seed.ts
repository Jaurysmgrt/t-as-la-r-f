/* Charge le catalogue de départ, les sources, les automatisations et crée le compte administrateur. Idempotent. */
import { randomBytes } from "node:crypto";
import { db } from "../src/server/db";
import { reindexRef } from "../src/server/catalog/indexing";
import { hashPassword } from "../src/server/password";
import { AUTOMATIONS, CATEGORIES, EDITORIAL_COLLECTIONS, REFS, RELATIONS, SOURCES } from "../db/seed/catalog";

async function main() {
  const sql = db();

  for (const [i, c] of CATEGORIES.entries()) {
    await sql`INSERT INTO categories (slug, name, description, position) VALUES (${c.slug}, ${c.name}, ${c.description}, ${i})
      ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, position = EXCLUDED.position`;
  }

  let created = 0;
  for (const r of REFS) {
    const [row] = await sql<{ id: string; inserted: boolean }[]>`
      INSERT INTO refs (slug, title, description, context, media_type, language, origin_country, era_start, era_end,
        origin_label, origin_platform, origin_status, moderation_status, is_sticker, rights_status, published_at)
      VALUES (${r.slug}, ${r.title}, ${r.description}, ${r.context ?? null}, ${r.media_type}, ${r.language}, ${r.country ?? null},
        ${r.era[0]}, ${r.era[1] ?? r.era[0]}, ${r.origin}, ${r.platform ?? null}, ${r.status}, 'published', ${!!r.sticker}, 'link_only',
        now() - (random() * interval '40 days'))
      ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, context = EXCLUDED.context
      RETURNING id, (xmax = 0) AS inserted`;
    if (row.inserted) created++;
    const kinds = ["alias", "quote", "misspelling", "work", "character", "emotion", "situation", "keyword", "person"] as const;
    for (const k of kinds) {
      for (const term of (r as unknown as Record<string, string[] | undefined>)[k] ?? []) {
        await sql`INSERT INTO ref_terms (ref_id, term, kind) VALUES (${row.id}, ${term}, ${k}) ON CONFLICT DO NOTHING`;
      }
    }
    for (const slug of r.categories) {
      await sql`INSERT INTO ref_categories (ref_id, category_id) SELECT ${row.id}, id FROM categories WHERE slug = ${slug} ON CONFLICT DO NOTHING`;
    }
    await reindexRef(row.id);
  }

  for (const [a, b, kind] of RELATIONS) {
    await sql`INSERT INTO ref_relations (from_id, to_id, kind)
      SELECT x.id, y.id, ${kind} FROM refs x, refs y WHERE x.slug = ${a} AND y.slug = ${b} ON CONFLICT DO NOTHING`;
  }

  for (const c of EDITORIAL_COLLECTIONS) {
    const [col] = await sql<{ id: string }[]>`
      INSERT INTO collections (owner_id, slug, title, description, visibility, is_editorial)
      VALUES (NULL, ${c.slug}, ${c.title}, ${c.description}, 'public', true)
      ON CONFLICT (slug) WHERE owner_id IS NULL DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description
      RETURNING id`;
    for (const [i, slug] of c.refs.entries()) {
      await sql`INSERT INTO collection_items (collection_id, ref_id, position) SELECT ${col.id}, id, ${i} FROM refs WHERE slug = ${slug} ON CONFLICT DO NOTHING`;
    }
    await sql`UPDATE collections SET cover_ref_id = (SELECT id FROM refs WHERE slug = ${c.refs[0]}) WHERE id = ${col.id}`;
  }

  for (const s of SOURCES) {
    await sql`INSERT INTO sources (slug, name, connector, config, enabled, access_mode, limits, reuse_terms, reliability, requires_key, sync_interval_minutes, status)
      VALUES (${s.slug}, ${s.name}, ${s.connector}, ${sql.json(s.config)}, false, ${s.access_mode}, ${s.limits}, ${s.reuse_terms},
        ${s.reliability}, ${s.requires_key}, ${s.sync_interval_minutes}, ${s.connector === "manual" ? "disabled" : "idle"})
      ON CONFLICT (slug) DO UPDATE SET access_mode = EXCLUDED.access_mode, limits = EXCLUDED.limits, reuse_terms = EXCLUDED.reuse_terms`;
  }

  for (const a of AUTOMATIONS) {
    await sql`INSERT INTO automations (slug, name, description, job_kind, interval_minutes, enabled, next_run_at)
      VALUES (${a.slug}, ${a.name}, ${a.description}, ${a.job_kind}, ${a.interval_minutes}, ${a.enabled}, now())
      ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description`;
  }

  await sql`INSERT INTO settings (key, value) VALUES ('ads_enabled', 'false'::jsonb), ('contributions_open', 'true'::jsonb),
    ('retention_days', '{"search_log":180,"events":395,"audit_log":730}'::jsonb) ON CONFLICT DO NOTHING`;

  const email = process.env.SEED_ADMIN_EMAIL ?? "admin@tas-la-ref.local";
  const [exists] = await sql`SELECT 1 FROM users WHERE email = ${email}`;
  if (!exists) {
    const password = process.env.SEED_ADMIN_PASSWORD ?? randomBytes(12).toString("base64url");
    await sql`INSERT INTO users (email, username, password_hash, display_name, role, email_verified_at)
      VALUES (${email}, 'admin', ${await hashPassword(password)}, 'Administration', 'admin', now())`;
    console.log(`Compte administrateur créé : ${email} / ${process.env.SEED_ADMIN_PASSWORD ? "(mot de passe fourni)" : password}`);
  }

  console.log(`Catalogue : ${REFS.length} références (${created} nouvelles), ${CATEGORIES.length} catégories, ${SOURCES.length} sources.`);
  await sql.end();
}

main().catch(async (e) => {
  console.error(e);
  await db().end();
  process.exit(1);
});
