/* Catalogue de départ, sources, automatisations et réglages. Idempotent : peut être relancé. */
import { resolveEmbed } from "./embeds";
import { db } from "./db";
import { reindexRef } from "./catalog/indexing";
import { hashPassword } from "./password";
import { AUTOMATIONS, CATEGORIES, EDITORIAL_COLLECTIONS, REFS, RELATIONS, SOURCES } from "../../db/seed/catalog";
import type { SeedRef } from "../../db/seed/catalog";
import { MORE_REFS } from "../../db/seed/catalog-more";
import { RECENT_REFS } from "../../db/seed/catalog-2020s";
import { CLASSIC_REFS } from "../../db/seed/catalog-classics";
import { SOCIAL_LINKS, VIDEO_LINKS } from "../../db/seed/links";
import { FR_REFS } from "../../db/seed/catalog-fr";
import { FUNNY_REFS } from "../../db/seed/catalog-funny";

const FUNNY_CATS = new Set(["reactions", "animaux", "videos-virales", "bd-dessins"]);
function funOf(r: SeedRef): number {
  return r.fun ?? (r.sticker || r.categories.some((c) => FUNNY_CATS.has(c)) ? 2 : 1);
}

const ALL_REFS = [...REFS, ...MORE_REFS, ...RECENT_REFS, ...CLASSIC_REFS, ...FR_REFS, ...FUNNY_REFS];

export async function runSeed(): Promise<{ refs: number; created: number }> {
  const sql = db();

  for (const [i, c] of CATEGORIES.entries()) {
    await sql`INSERT INTO categories (slug, name, description, position) VALUES (${c.slug}, ${c.name}, ${c.description}, ${i})
      ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, position = EXCLUDED.position`;
  }

  let created = 0;
  for (const r of ALL_REFS) {
    const [row] = await sql<{ id: string; inserted: boolean }[]>`
      INSERT INTO refs (slug, title, description, context, media_type, language, origin_country, era_start, era_end,
        origin_label, origin_platform, origin_status, moderation_status, is_sticker, rights_status, published_at, fun)
      VALUES (${r.slug}, ${r.title}, ${r.description}, ${r.context ?? null}, ${r.media_type}, ${r.language}, ${r.country ?? null},
        ${r.era[0]}, ${r.era[1] ?? r.era[0]}, ${r.origin}, ${r.platform ?? null}, ${r.status}, 'published', ${!!r.sticker}, 'link_only',
        now() - (random() * interval '40 days'), ${funOf(r)})
      ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, context = EXCLUDED.context, fun = EXCLUDED.fun
      RETURNING id, (xmax = 0) AS inserted`;
    if (row.inserted) created++;
    const vid = VIDEO_LINKS[r.slug];
    const social = SOCIAL_LINKS[r.slug];
    const link = r.link ?? social ?? (vid ? `https://www.youtube.com/watch?v=${vid[0]}` : null);
    if (link) {
      // Lecteur et miniature officiels ; ne remplace jamais un lien déjà choisi dans le studio
      const [cur] = await sql<{ embed_url: string | null; thumb_url: string | null; external_url: string | null; embed_provider: string | null }[]>`
        SELECT embed_url, thumb_url, external_url, embed_provider FROM refs WHERE id = ${row.id}`;
      // Une vidéo d'origine (TikTok, Instagram) remplace une simple image, jamais une vidéo déjà en place
      const isVideo = ["youtube", "tiktok", "instagram", "vimeo", "dailymotion"].includes(cur.embed_provider ?? "");
      const free = !cur.embed_url && !cur.thumb_url;
      const upgrade = !!social && !isVideo && cur.external_url !== link;
      const e = free || upgrade ? await resolveEmbed(link) : null;
      if (e && (social || r.link || !vid || vid[1].test(e.title ?? ""))) {
        await sql`UPDATE refs SET external_url = ${link}, embed_url = ${e.embedUrl}, thumb_url = ${e.thumbUrl}, preview_url = ${e.previewUrl},
          embed_provider = ${e.provider}, attribution = ${e.attribution}, origin_platform = coalesce(origin_platform, ${e.provider === "youtube" ? "YouTube" : e.provider === "tiktok" ? "TikTok" : e.provider === "instagram" ? "Instagram" : null})
          WHERE id = ${row.id}`;
      }
    }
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
      VALUES (${s.slug}, ${s.name}, ${s.connector}, ${sql.json(s.config)}, ${"enabled" in s ? !!s.enabled : false}, ${s.access_mode}, ${s.limits}, ${s.reuse_terms},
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

  // Compte admin : seulement si un mot de passe est fourni (sinon, promouvoir un compte existant en SQL)
  if (process.env.SEED_ADMIN_PASSWORD) {
  const email = process.env.SEED_ADMIN_EMAIL ?? "admin@tas-la-ref.local";
  const [exists] = await sql`SELECT 1 FROM users WHERE email = ${email}`;
  if (!exists) {
    const password = process.env.SEED_ADMIN_PASSWORD;
    await sql`INSERT INTO users (email, username, password_hash, display_name, role, email_verified_at)
      VALUES (${email}, 'admin', ${await hashPassword(password)}, 'Administration', 'admin', now())`;
    console.log(`Compte administrateur créé : ${email} / (mot de passe fourni)`);
  }

  }
  return { refs: ALL_REFS.length, created };
}

