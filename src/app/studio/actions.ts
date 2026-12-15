"use server";

import { resolveEmbed } from "@/server/embeds";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import QRCode from "qrcode";
import { z } from "zod";
import type { ActionResult } from "@/app/actions/result";
import { audit } from "@/server/audit";
import { AuthError, assertPermission, assertUser, requestMeta } from "@/server/auth";
import { reindexRef } from "@/server/catalog/indexing";
import { db } from "@/server/db";
import { enqueue, runNextJob, syncSource } from "@/server/jobs";
import { embedPendingRefs } from "@/server/ai/embeddings";

/** Après la réponse : traite la file (embeddings, transcription) sans faire attendre l'interface. */
function drainQueueLater() {
  after(async () => {
    try {
      await embedPendingRefs(16);
      for (let i = 0; i < 5 && (await runNextJob()); i++);
    } catch (e) {
      console.error("[after]", e);
    }
  });
}
import { deleteMedia, ingestMedia, MediaError } from "@/server/media/process";
import { ROLES, type Permission } from "@/server/permissions";
import { newTotpSecret, verifyTotp } from "@/server/security";
import { notifyDecision } from "@/server/notify";
import { slugify } from "@/server/search/text";

type R<T = unknown> = ActionResult<T>;

/** Exécute une action du studio : permission vérifiée côté serveur, erreurs converties en message clair. */
async function act<T>(perm: Permission, fn: (actor: { id: string; ipHash: string | null }) => Promise<R<T>>, paths: string[] = []): Promise<R<T>> {
  try {
    const u = await assertPermission(perm);
    const meta = await requestMeta();
    const r = await fn({ id: u.id, ipHash: meta.ipHash });
    for (const p of paths) revalidatePath(p);
    return r;
  } catch (e) {
    if (e instanceof AuthError || e instanceof MediaError) return { ok: false, error: e.message };
    if (e instanceof z.ZodError) return { ok: false, error: e.issues[0]?.message ?? "Données invalides." };
    console.error("[studio]", e);
    return { ok: false, error: e instanceof Error ? e.message : "L'action a échoué." };
  }
}

const uuid = z.string().uuid("Identifiant invalide.");

// ───────────── Alertes & réglages ─────────────
export async function ackAlert(id: number) {
  return act("studio.access", async (a) => {
    await db()`UPDATE alerts SET acknowledged_at = now() WHERE id = ${id}`;
    await audit(a.id, "alert.ack", { type: "alert", id });
    return { ok: true, message: "Alerte classée" };
  }, ["/studio"]);
}

export async function setSetting(key: "ads_enabled" | "contributions_open", value: boolean) {
  return act("settings.manage", async (a) => {
    await db()`INSERT INTO settings (key, value) VALUES (${key}, ${db().json(value)}) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`;
    await audit(a.id, "settings.update", { type: "setting", id: key }, { value });
    return { ok: true, message: "Réglage enregistré" };
  }, ["/studio", "/studio/publicites"]);
}

// ───────────── Catalogue ─────────────
const TERM_KINDS = ["alias", "quote", "misspelling", "work", "character", "person", "emotion", "situation", "keyword"] as const;

const refSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1, "Le titre est obligatoire.").max(140),
  slug: z.string().trim().max(90).optional(),
  description: z.string().trim().max(3000).default(""),
  context: z.string().trim().max(3000).optional(),
  media_type: z.enum(["image", "gif", "video", "text"]),
  language: z.string().trim().min(2).max(8),
  origin_label: z.string().trim().max(200).optional(),
  origin_platform: z.string().trim().max(100).optional(),
  origin_country: z.string().trim().max(4).optional(),
  era_start: z.string().regex(/^(\d{4})?$/, "Année de début invalide.").optional(),
  era_end: z.string().regex(/^(\d{4})?$/, "Année de fin invalide.").optional(),
  origin_status: z.enum(["confirmed", "estimated", "unknown"]),
  metadata_status: z.enum(["manual", "ai_suggested", "verified"]).default("manual"),
  moderation_status: z.enum(["draft", "pending", "published", "rejected", "archived"]),
  rights_status: z.enum(["link_only", "licensed", "user_owned", "fair_use_review", "takedown"]),
  license: z.string().trim().max(200).optional(),
  external_url: z.string().trim().url("Lien externe invalide.").max(500).optional().or(z.literal("")),
  embed_url: z
    .string()
    .trim()
    .max(500)
    .refine((v) => !v || /^https:\/\/(www\.youtube-nocookie\.com\/embed\/|giphy\.com\/embed\/)/.test(v), "Intégration acceptée : youtube-nocookie.com/embed/… ou giphy.com/embed/…")
    .optional(),
  is_sticker: z.string().optional(),
  sensitive: z.string().optional(),
});

const lines = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 80);

export async function saveRef(_: R<{ id: string }> | null, form: FormData): Promise<R<{ id: string }>> {
  return act("catalog.edit", async (a) => {
    const d = refSchema.parse(Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")));
    const sql = db();
    const era0 = d.era_start ? Number(d.era_start) : null;
    const era1 = d.era_end ? Number(d.era_end) : era0;
    if (era0 && era1 && era1 < era0) return { ok: false, error: "L'année de fin précède l'année de début." };
    let slug = slugify(d.slug || d.title);
    const [clash] = await sql<{ id: string }[]>`SELECT id FROM refs WHERE slug = ${slug} AND id::text <> ${d.id ?? ""}`;
    if (clash) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    const vals = {
      slug, title: d.title, description: d.description, context: d.context || null, media_type: d.media_type, language: d.language,
      origin_label: d.origin_label || null, origin_platform: d.origin_platform || null, origin_country: d.origin_country || null,
      era_start: era0, era_end: era1, origin_status: d.origin_status, metadata_status: d.metadata_status,
      moderation_status: d.moderation_status, rights_status: d.rights_status, license: d.license || null,
      external_url: d.external_url || null, embed_url: d.embed_url || null, is_sticker: d.is_sticker === "on", sensitive: d.sensitive === "on",
    };
    // Lien de plateforme (YouTube, GIPHY, Tenor, TikTok, Commons…) : on récupère lecteur, miniature et attribution officiels
    const ext: Record<string, string | null> = { thumb_url: null, preview_url: null, embed_provider: null, attribution: null };
    if (vals.external_url) {
      const e = await resolveEmbed(vals.external_url);
      if (e) {
        Object.assign(ext, { thumb_url: e.thumbUrl, preview_url: e.previewUrl, embed_provider: e.provider, attribution: e.attribution });
        vals.embed_url = vals.embed_url || e.embedUrl;
        vals.license = vals.license || e.license;
        if (!vals.origin_platform) vals.origin_platform = ({ youtube: "YouTube", giphy: "GIPHY", tenor: "Tenor", tiktok: "TikTok", instagram: "Instagram", wikimedia: "Wikimedia Commons", vimeo: "Vimeo", dailymotion: "Dailymotion" } as const)[e.provider];
      }
    }
    Object.assign(vals, ext);
    let id = d.id;
    await sql.begin(async (tx) => {
      if (id) {
        const r = await tx`UPDATE refs SET ${tx(vals)}, updated_at = now(),
          published_at = CASE WHEN ${vals.moderation_status} = 'published' THEN coalesce(published_at, now()) ELSE published_at END,
          archived_at = CASE WHEN ${vals.moderation_status} = 'archived' THEN now() ELSE NULL END
          WHERE id = ${id} RETURNING id`;
        if (!r.length) throw new Error("Référence introuvable.");
      } else {
        const [row] = await tx<{ id: string }[]>`INSERT INTO refs ${tx({ ...vals, created_by: a.id })} RETURNING id`;
        id = row.id;
        if (vals.moderation_status === "published") await tx`UPDATE refs SET published_at = now() WHERE id = ${id}`;
      }
      await tx`DELETE FROM ref_terms WHERE ref_id = ${id!}`;
      for (const k of TERM_KINDS) {
        for (const term of lines(form.get(`terms_${k}`))) {
          await tx`INSERT INTO ref_terms (ref_id, term, kind) VALUES (${id!}, ${term.slice(0, 300)}, ${k}) ON CONFLICT DO NOTHING`;
        }
      }
      await tx`DELETE FROM ref_categories WHERE ref_id = ${id!}`;
      for (const c of form.getAll("categories").map(Number).filter(Number.isInteger)) {
        await tx`INSERT INTO ref_categories (ref_id, category_id) VALUES (${id!}, ${c}) ON CONFLICT DO NOTHING`;
      }
      // Visibilité du média principal alignée sur la publication et les droits
      await tx`UPDATE media SET visibility = CASE WHEN ${vals.moderation_status} = 'published' AND ${vals.rights_status} <> 'takedown' THEN 'public' ELSE 'private' END
        WHERE id IN (SELECT primary_media_id FROM refs WHERE id = ${id!} UNION SELECT media_id FROM ref_media WHERE ref_id = ${id!})`;
    });
    await reindexRef(id!);
    drainQueueLater();
    await audit(a.id, d.id ? "catalog.update" : "catalog.create", { type: "ref", id: id! }, { title: d.title, status: d.moderation_status }, a.ipHash);
    revalidatePath(`/ref/${slug}`);
    return { ok: true, message: d.id ? "Référence enregistrée" : "Référence créée", data: { id: id! } };
  }, ["/studio/catalogue", "/"]);
}

export async function bulkSetStatus(ids: string[], status: "published" | "archived" | "draft") {
  return act("catalog.edit", async (a) => {
    const list = z.array(uuid).max(500).parse(ids);
    await db()`UPDATE refs SET moderation_status = ${status}, updated_at = now(),
      published_at = CASE WHEN ${status} = 'published' THEN coalesce(published_at, now()) ELSE published_at END,
      archived_at = CASE WHEN ${status} = 'archived' THEN now() ELSE NULL END WHERE id = ANY(${list}::uuid[])`;
    await db()`UPDATE media SET visibility = CASE WHEN ${status} = 'published' THEN 'public' ELSE 'private' END
      WHERE id IN (SELECT primary_media_id FROM refs WHERE id = ANY(${list}::uuid[]) AND rights_status <> 'takedown')`;
    await audit(a.id, "catalog.bulk_status", { type: "ref", id: list.join(",").slice(0, 200) }, { status, count: list.length }, a.ipHash);
    return { ok: true, message: `${list.length} référence(s) mise(s) à jour` };
  }, ["/studio/catalogue", "/"]);
}

export async function deleteRef(id: string) {
  return act("catalog.delete", async (a) => {
    const [r] = await db()<{ title: string; primary_media_id: string | null }[]>`DELETE FROM refs WHERE id = ${uuid.parse(id)} RETURNING title, primary_media_id`;
    if (!r) return { ok: false, error: "Référence introuvable." };
    if (r.primary_media_id) {
      const [used] = await db()`SELECT 1 FROM refs WHERE primary_media_id = ${r.primary_media_id} UNION SELECT 1 FROM ref_media WHERE media_id = ${r.primary_media_id}`;
      if (!used) await deleteMedia(r.primary_media_id);
    }
    await audit(a.id, "catalog.delete", { type: "ref", id }, { title: r.title }, a.ipHash);
    return { ok: true, message: "Référence supprimée définitivement" };
  }, ["/studio/catalogue", "/"]);
}

export async function uploadRefMedia(refId: string, form: FormData): Promise<R<{ duplicates: number }>> {
  return act("catalog.edit", async (a) => {
    const file = form.get("file");
    if (!(file instanceof File) || !file.size) return { ok: false, error: "Choisis un fichier." };
    const [ref] = await db()<{ moderation_status: string; rights_status: string; primary_media_id: string | null }[]>`
      SELECT moderation_status, rights_status, primary_media_id FROM refs WHERE id = ${uuid.parse(refId)}`;
    if (!ref) return { ok: false, error: "Référence introuvable." };
    const visibility = ref.moderation_status === "published" && ref.rights_status !== "takedown" ? "public" : "private";
    const m = await ingestMedia(Buffer.from(await file.arrayBuffer()), { createdBy: a.id, visibility });
    const asPrimary = form.get("as") !== "gallery";
    if (asPrimary) {
      await db()`UPDATE refs SET primary_media_id = ${m.id},
        media_type = (SELECT CASE kind WHEN 'gif' THEN 'gif' WHEN 'video' THEN 'video' ELSE 'image' END FROM media WHERE id = ${m.id}), updated_at = now()
        WHERE id = ${refId}`;
      if (ref.primary_media_id && ref.primary_media_id !== m.id) {
        await db()`INSERT INTO ref_media (ref_id, media_id, label) VALUES (${refId}, ${ref.primary_media_id}, 'Version précédente') ON CONFLICT DO NOTHING`;
      }
    } else {
      await db()`INSERT INTO ref_media (ref_id, media_id, label, position) VALUES (${refId}, ${m.id}, ${String(form.get("label") ?? "") || null},
        coalesce((SELECT max(position) + 1 FROM ref_media WHERE ref_id = ${refId}), 0)) ON CONFLICT DO NOTHING`;
    }
    await db()`UPDATE media SET visibility = ${visibility} WHERE id = ${m.id}`;
    await reindexRef(refId);
    const [mk] = await db()<{ kind: string }[]>`SELECT kind FROM media WHERE id = ${m.id}`;
    if (mk?.kind === "video") await enqueue("media.transcribe", { refId, mediaId: m.id }, { dedupeKey: `asr:${refId}` });
    drainQueueLater();
    await audit(a.id, "catalog.media_upload", { type: "ref", id: refId }, { media: m.id, duplicateOf: m.duplicateOf }, a.ipHash);
    const asrNote = mk?.kind === "video" ? " La transcription automatique démarre en arrière-plan." : "";
    const dupNote = m.duplicateOf ? " Ce fichier existait déjà : il a été réutilisé." : m.nearDuplicates.length ? ` ${m.nearDuplicates.length} image(s) très proche(s) déjà au catalogue : vérifie la page Qualité.` : "";
    return { ok: true, message: `Média ajouté.${dupNote}${asrNote}`, data: { duplicates: m.nearDuplicates.length } };
  }, ["/studio/catalogue"]);
}

export async function removeGalleryMedia(refId: string, mediaId: string) {
  return act("catalog.edit", async (a) => {
    await db()`DELETE FROM ref_media WHERE ref_id = ${refId} AND media_id = ${mediaId}`;
    await audit(a.id, "catalog.media_remove", { type: "ref", id: refId }, { media: mediaId });
    return { ok: true, message: "Média retiré de la fiche" };
  }, ["/studio/catalogue"]);
}

export async function clearPrimaryMedia(refId: string) {
  return act("catalog.edit", async (a) => {
    await db()`UPDATE refs SET primary_media_id = NULL WHERE id = ${refId}`;
    await reindexRef(refId);
    await audit(a.id, "catalog.media_clear", { type: "ref", id: refId });
    return { ok: true, message: "Média principal retiré" };
  }, ["/studio/catalogue"]);
}

const sourceSchema = z.object({
  url: z.string().trim().url("Adresse invalide.").max(500),
  label: z.string().trim().max(120).optional(),
  kind: z.enum(["original", "reference", "archive", "license", "article"]),
  license: z.string().trim().max(120).optional(),
  attribution: z.string().trim().max(200).optional(),
  verified: z.string().optional(),
});

export async function addRefSource(refId: string, form: FormData) {
  return act("catalog.edit", async (a) => {
    const d = sourceSchema.parse(Object.fromEntries(form));
    await db()`INSERT INTO ref_sources (ref_id, url, label, kind, license, attribution, verified)
      VALUES (${refId}, ${d.url}, ${d.label || null}, ${d.kind}, ${d.license || null}, ${d.attribution || null}, ${d.verified === "on"})`;
    await audit(a.id, "catalog.source_add", { type: "ref", id: refId }, { url: d.url });
    return { ok: true, message: "Source ajoutée" };
  }, ["/studio/catalogue"]);
}

export async function removeRefSource(sourceId: string) {
  return act("catalog.edit", async (a) => {
    await db()`DELETE FROM ref_sources WHERE id = ${sourceId}`;
    await audit(a.id, "catalog.source_remove", { type: "ref_source", id: sourceId });
    return { ok: true, message: "Source retirée" };
  }, ["/studio/catalogue"]);
}

export async function addRelation(refId: string, form: FormData) {
  return act("catalog.edit", async (a) => {
    const target = String(form.get("target") ?? "").trim();
    const kind = z.enum(["variant", "remix", "crop", "translation", "subtitle", "video_version", "community_version", "same_origin", "related"]).parse(form.get("kind"));
    const [t] = await db()<{ id: string }[]>`SELECT id FROM refs WHERE slug = ${slugify(target)} OR slug = ${target} OR id::text = ${target}`;
    if (!t) return { ok: false, error: "Référence cible introuvable (indique son identifiant de page, ex. c-est-pas-faux)." };
    if (t.id === refId) return { ok: false, error: "Une référence ne peut pas être liée à elle-même." };
    await db()`INSERT INTO ref_relations (from_id, to_id, kind, note, created_by) VALUES (${refId}, ${t.id}, ${kind}, ${String(form.get("note") ?? "") || null}, ${a.id}) ON CONFLICT DO NOTHING`;
    await audit(a.id, "catalog.relation_add", { type: "ref", id: refId }, { to: t.id, kind });
    return { ok: true, message: "Lien ajouté" };
  }, ["/studio/catalogue"]);
}

export async function removeRelation(fromId: string, toId: string, kind: string) {
  return act("catalog.edit", async (a) => {
    await db()`DELETE FROM ref_relations WHERE from_id = ${fromId} AND to_id = ${toId} AND kind = ${kind}`;
    await audit(a.id, "catalog.relation_remove", { type: "ref", id: fromId }, { to: toId, kind });
    return { ok: true, message: "Lien retiré" };
  }, ["/studio/catalogue"]);
}

/** Lance la transcription automatique (Whisper local) de la vidéo principale. */
export async function transcribeNow(refId: string) {
  return act("catalog.edit", async (a) => {
    const jobId = await enqueue("media.transcribe", { refId }, { dedupeKey: `asr:${refId}` });
    if (!jobId) return { ok: false, error: "Une transcription est déjà en cours." };
    await audit(a.id, "catalog.transcribe", { type: "ref", id: refId });
    const start = Date.now();
    while (Date.now() - start < 55_000) {
      const [j] = await db()<{ status: string; last_error: string | null; result: { segments?: number } | null }[]>`SELECT status, last_error, result FROM jobs WHERE id = ${jobId}`;
      if (j.status === "done") return { ok: true, message: `Transcription terminée : ${j.result?.segments ?? 0} segment(s)` };
      if (j.status === "failed") return { ok: false, error: `Échec : ${j.last_error}` };
      if (!(await runNextJob())) await new Promise((r) => setTimeout(r, 500));
    }
    return { ok: true, message: "Transcription lancée : elle se termine en arrière-plan." };
  }, ["/studio/catalogue"]);
}

/** Transcription manuelle ou sous-titres collés (format « 00:01.5 texte » ou une phrase par ligne). */
export async function saveTranscript(refId: string, form: FormData) {
  return act("catalog.edit", async (a) => {
    const raw = String(form.get("transcript") ?? "").slice(0, 20000);
    const source = z.enum(["manual", "subtitles", "asr"]).parse(form.get("source") ?? "manual");
    await db().begin(async (tx) => {
      await tx`DELETE FROM transcripts WHERE ref_id = ${refId} AND source = ${source}`;
      for (const line of raw.split("\n").map((l) => l.trim()).filter(Boolean)) {
        const m = line.match(/^(?:(\d{1,2}):)?(\d{1,2}(?:[.,]\d+)?)\s+(.*)$/);
        const ms = m ? Math.round(((Number(m[1] ?? 0) * 60) + Number(m[2].replace(",", "."))) * 1000) : null;
        await tx`INSERT INTO transcripts (ref_id, start_ms, text, source) VALUES (${refId}, ${ms}, ${(m ? m[3] : line).slice(0, 1000)}, ${source})`;
      }
    });
    await reindexRef(refId);
    await audit(a.id, "catalog.transcript", { type: "ref", id: refId });
    return { ok: true, message: "Transcription enregistrée et indexée" };
  }, ["/studio/catalogue"]);
}

// ───────────── Propositions ─────────────
interface ContribPayload { title: string; description: string; quotes: string[]; aliases: string[]; keywords: string[]; origin: string | null; source_url: string | null; era: number | null; language: string; media_type: string; rights: string }

export async function approveContribution(id: string, form: FormData) {
  return act("moderation.review", async (a) => {
    const sql = db();
    const [c] = await sql<{ id: string; user_id: string | null; payload: ContribPayload; media_id: string | null; ref_id: string | null; status: string; kind: string }[]>`
      SELECT id, user_id, payload, media_id, ref_id, status, kind FROM contributions WHERE id = ${uuid.parse(id)}`;
    if (!c) return { ok: false, error: "Proposition introuvable." };
    if (c.status !== "pending" && c.status !== "changes_requested") return { ok: false, error: "Proposition déjà traitée." };
    const mode = String(form.get("mode") ?? "publish"); // publish | draft | merge
    const p = c.payload;
    const rights = p.rights === "own" ? "user_owned" : p.rights === "licensed" ? "licensed" : "link_only";
    let refId = c.ref_id;
    if (mode === "merge") {
      const target = String(form.get("target") ?? "");
      const [t] = await sql<{ id: string }[]>`SELECT id FROM refs WHERE slug = ${target} OR id::text = ${target}`;
      if (!t) return { ok: false, error: "Référence cible introuvable pour la fusion." };
      refId = t.id;
    }
    await sql.begin(async (tx) => {
      if (!refId) {
        let slug = slugify(p.title);
        const [x] = await tx`SELECT 1 FROM refs WHERE slug = ${slug}`;
        if (x) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
        const status = mode === "draft" ? "draft" : "published";
        const [r] = await tx<{ id: string }[]>`
          INSERT INTO refs (slug, title, description, media_type, language, origin_label, era_start, era_end, origin_status, moderation_status,
            rights_status, primary_media_id, created_by, published_at)
          VALUES (${slug}, ${p.title}, ${p.description}, ${p.media_type}, ${p.language}, ${p.origin}, ${p.era}, ${p.era}, ${p.origin ? "estimated" : "unknown"},
            ${status}, ${rights}, ${c.media_id}, ${c.user_id}, ${status === "published" ? new Date() : null})
          RETURNING id`;
        refId = r.id;
      } else if (c.media_id) {
        // Complète une fiche existante : le média devient une variante visuelle
        await tx`INSERT INTO ref_media (ref_id, media_id, label) VALUES (${refId}, ${c.media_id}, 'Proposition de la communauté') ON CONFLICT DO NOTHING`;
        await tx`UPDATE refs SET primary_media_id = coalesce(primary_media_id, ${c.media_id}) WHERE id = ${refId}`;
      }
      const add = async (kind: string, xs: string[]) => {
        for (const t of xs) await tx`INSERT INTO ref_terms (ref_id, term, kind) VALUES (${refId!}, ${t.slice(0, 300)}, ${kind}) ON CONFLICT DO NOTHING`;
      };
      await add("quote", p.quotes);
      await add("alias", mode === "merge" ? [p.title, ...p.aliases] : p.aliases);
      await add("keyword", p.keywords);
      if (p.source_url) await tx`INSERT INTO ref_sources (ref_id, url, kind, verified) VALUES (${refId!}, ${p.source_url}, 'reference', false)`;
      if (c.media_id) {
        await tx`UPDATE media SET visibility = CASE WHEN (SELECT moderation_status FROM refs WHERE id = ${refId!}) = 'published' THEN 'public' ELSE 'private' END WHERE id = ${c.media_id}`;
      }
      await tx`UPDATE contributions SET status = 'approved', reviewer_id = ${a.id}, reviewed_at = now(), ref_id = ${refId!},
        review_note = ${String(form.get("note") ?? "") || null} WHERE id = ${c.id}`;
      if (c.user_id) await tx`UPDATE users SET role = 'contributor' WHERE id = ${c.user_id} AND role = 'user'`;
    });
    await reindexRef(refId!);
    if (c.media_id) await enqueue("media.transcribe", { refId, mediaId: c.media_id }, { dedupeKey: `asr:${refId}` });
    drainQueueLater();
    await audit(a.id, "moderation.approve", { type: "contribution", id: c.id }, { ref: refId, mode }, a.ipHash);
    return { ok: true, message: mode === "merge" ? "Fusionnée avec la fiche existante" : mode === "draft" ? "Acceptée en brouillon" : "Publiée" };
  }, ["/studio/moderation", "/studio", "/"]);
}

export async function reviewContribution(id: string, decision: "rejected" | "changes_requested", form: FormData) {
  return act("moderation.review", async (a) => {
    const note = z.string().trim().min(3, "Explique la décision en quelques mots : le contributeur la verra.").max(1000).parse(form.get("note"));
    const [c] = await db()<{ media_id: string | null; user_id: string | null }[]>`
      UPDATE contributions SET status = ${decision}, reviewer_id = ${a.id}, reviewed_at = now(), review_note = ${note}
      WHERE id = ${uuid.parse(id)} AND status IN ('pending','changes_requested') RETURNING media_id, user_id`;
    if (!c) return { ok: false, error: "Proposition introuvable ou déjà traitée." };
    if (decision === "rejected" && c.user_id) after(() => notifyDecision(c.user_id!, "ta proposition de référence a été refusée", note));
    if (decision === "rejected" && c.media_id) {
      const [used] = await db()`SELECT 1 FROM refs WHERE primary_media_id = ${c.media_id} UNION SELECT 1 FROM ref_media WHERE media_id = ${c.media_id}`;
      if (!used) await deleteMedia(c.media_id);
    }
    await audit(a.id, `moderation.${decision}`, { type: "contribution", id }, { note }, a.ipHash);
    return { ok: true, message: decision === "rejected" ? "Proposition refusée" : "Demande de complément envoyée" };
  }, ["/studio/moderation", "/studio"]);
}

// ───────────── Signalements ─────────────
export async function resolveReport(id: string, form: FormData) {
  return act("reports.handle", async (a) => {
    const actionKind = z.enum(["none", "unpublish", "takedown", "sensitive", "suspend"]).parse(form.get("action") ?? "none");
    const note = String(form.get("note") ?? "").slice(0, 1000);
    const [r] = await db()<{ target_type: string; target_id: string }[]>`SELECT target_type, target_id FROM reports WHERE id = ${uuid.parse(id)} AND status = 'open'`;
    if (!r) return { ok: false, error: "Signalement introuvable ou déjà traité." };
    if (r.target_type === "ref") {
      if (actionKind === "unpublish") await db()`UPDATE refs SET moderation_status = 'archived', archived_at = now() WHERE id = ${r.target_id}`;
      if (actionKind === "takedown") {
        await db()`UPDATE refs SET rights_status = 'takedown' WHERE id = ${r.target_id}`;
        await db()`UPDATE media SET visibility = 'private' WHERE id IN (SELECT primary_media_id FROM refs WHERE id = ${r.target_id} UNION SELECT media_id FROM ref_media WHERE ref_id = ${r.target_id})`;
      }
      if (actionKind === "sensitive") await db()`UPDATE refs SET sensitive = true WHERE id = ${r.target_id}`;
    }
    if (r.target_type === "collection" && actionKind === "unpublish") await db()`UPDATE collections SET visibility = 'private' WHERE id = ${r.target_id}`;
    if (actionKind === "suspend") {
      const userId = r.target_type === "user" ? r.target_id : (await db()<{ owner_id: string }[]>`SELECT owner_id FROM collections WHERE id = ${r.target_id}`)[0]?.owner_id;
      if (userId) {
        await assertPermission("users.suspend");
        await db()`UPDATE users SET status = 'suspended', suspended_reason = ${note || "Signalement"} WHERE id = ${userId} AND role <> 'admin'`;
        await db()`DELETE FROM sessions WHERE user_id = ${userId}`;
        after(() => notifyDecision(userId, "ton compte a été suspendu", note));
      }
    }
    await db()`UPDATE reports SET status = ${actionKind === "none" ? "dismissed" : "resolved"}, resolution = ${`${actionKind}${note ? ` — ${note}` : ""}`},
      resolved_by = ${a.id}, resolved_at = now() WHERE id = ${id}`;
    await audit(a.id, "report.resolve", { type: "report", id }, { action: actionKind, target: r.target_id, note }, a.ipHash);
    return { ok: true, message: actionKind === "none" ? "Signalement classé sans suite" : "Signalement traité" };
  }, ["/studio/signalements", "/studio", "/"]);
}

// ───────────── Utilisateurs ─────────────
export async function setUserStatus(userId: string, status: "active" | "suspended", form?: FormData) {
  return act("users.suspend", async (a) => {
    if (userId === a.id) return { ok: false, error: "Tu ne peux pas suspendre ton propre compte." };
    const [t] = await db()<{ role: string }[]>`SELECT role FROM users WHERE id = ${uuid.parse(userId)}`;
    if (!t) return { ok: false, error: "Utilisateur introuvable." };
    if (t.role === "admin") return { ok: false, error: "Un administrateur ne peut pas être suspendu depuis ici." };
    const reason = form ? String(form.get("reason") ?? "").slice(0, 500) : "";
    await db()`UPDATE users SET status = ${status}, suspended_reason = ${status === "suspended" ? reason || null : null}, updated_at = now() WHERE id = ${userId}`;
    if (status === "suspended") {
      await db()`DELETE FROM sessions WHERE user_id = ${userId}`;
      after(() => notifyDecision(userId, "ton compte a été suspendu", reason));
    }
    await audit(a.id, status === "suspended" ? "user.suspend" : "user.reactivate", { type: "user", id: userId }, { reason }, a.ipHash);
    return { ok: true, message: status === "suspended" ? "Compte suspendu et déconnecté" : "Compte réactivé" };
  }, ["/studio/utilisateurs"]);
}

export async function setUserRole(userId: string, form: FormData) {
  return act("users.roles", async (a) => {
    const role = z.enum(ROLES).parse(form.get("role"));
    if (userId === a.id) return { ok: false, error: "Demande à un autre administrateur de modifier ton rôle." };
    await db()`UPDATE users SET role = ${role}, updated_at = now() WHERE id = ${uuid.parse(userId)}`;
    await db()`UPDATE sessions SET studio_verified_at = NULL WHERE user_id = ${userId}`;
    await audit(a.id, "user.role", { type: "user", id: userId }, { role }, a.ipHash);
    return { ok: true, message: "Rôle modifié" };
  }, ["/studio/utilisateurs"]);
}

// ───────────── Tendances ─────────────
export async function setTrendStatus(id: string, status: "validated" | "rejected" | "featured" | "detected") {
  return act("trends.manage", async (a) => {
    await db()`UPDATE trends SET status = ${status}, reviewed_by = ${a.id} WHERE id = ${uuid.parse(id)}`;
    await audit(a.id, "trend.status", { type: "trend", id }, { status });
    return { ok: true, message: { validated: "Tendance validée", rejected: "Détection rejetée", featured: "Tendance mise en avant", detected: "Remise en attente" }[status] };
  }, ["/studio/tendances", "/tendances", "/"]);
}

export async function linkTrendRef(id: string, form: FormData) {
  return act("trends.manage", async (a) => {
    const target = String(form.get("target") ?? "").trim();
    const [t] = await db()<{ id: string }[]>`SELECT id FROM refs WHERE slug = ${target} OR id::text = ${target}`;
    if (!t) return { ok: false, error: "Référence introuvable." };
    await db()`INSERT INTO trend_refs (trend_id, ref_id) VALUES (${id}, ${t.id}) ON CONFLICT DO NOTHING`;
    await audit(a.id, "trend.link", { type: "trend", id }, { ref: t.id });
    return { ok: true, message: "Référence associée" };
  }, ["/studio/tendances"]);
}

export async function unlinkTrendRef(id: string, refId: string) {
  return act("trends.manage", async () => {
    await db()`DELETE FROM trend_refs WHERE trend_id = ${id} AND ref_id = ${refId}`;
    return { ok: true, message: "Association retirée" };
  }, ["/studio/tendances"]);
}

export async function createTrend(form: FormData) {
  return act("trends.manage", async (a) => {
    const label = z.string().trim().min(2).max(120).parse(form.get("label"));
    const [t] = await db()<{ id: string }[]>`INSERT INTO trends (key, label, status, confidence, reviewed_by)
      VALUES (${`manual:${slugify(label)}`}, ${label}, 'validated', 'insufficient', ${a.id}) ON CONFLICT (key) DO UPDATE SET label = EXCLUDED.label RETURNING id`;
    await audit(a.id, "trend.create", { type: "trend", id: t.id }, { label });
    return { ok: true, message: "Tendance éditoriale créée (sans score : aucune donnée inventée)" };
  }, ["/studio/tendances"]);
}

// ───────────── Sources & ingestion ─────────────
export async function toggleSource(id: number) {
  return act("sources.manage", async (a) => {
    const [s] = await db()<{ enabled: boolean; connector: string }[]>`
      UPDATE sources SET enabled = NOT enabled, status = CASE WHEN enabled THEN 'disabled' ELSE 'idle' END WHERE id = ${id} AND connector <> 'manual' RETURNING enabled, connector`;
    if (!s) return { ok: false, error: "Cette source ne se synchronise pas automatiquement (ajout manuel uniquement)." };
    await audit(a.id, "source.toggle", { type: "source", id }, { enabled: s.enabled });
    return { ok: true, message: s.enabled ? "Source activée" : "Source suspendue" };
  }, ["/studio/sources"]);
}

export async function updateSource(id: number, form: FormData) {
  return act("sources.manage", async (a) => {
    const interval = z.coerce.number().int().min(15).max(10080).parse(form.get("interval"));
    let config: unknown;
    try {
      config = JSON.parse(String(form.get("config") ?? "{}"));
    } catch {
      return { ok: false, error: "Configuration : JSON invalide." };
    }
    await db()`UPDATE sources SET sync_interval_minutes = ${interval}, config = ${db().json(config as never)} WHERE id = ${id}`;
    await audit(a.id, "source.update", { type: "source", id }, { interval });
    return { ok: true, message: "Source enregistrée" };
  }, ["/studio/sources"]);
}

export async function syncSourceNow(id: number) {
  return act("sources.manage", async (a) => {
    await audit(a.id, "source.sync_manual", { type: "source", id });
    try {
      const r = await syncSource(id);
      return { ok: true, message: `Synchronisation terminée : ${r.fetched} éléments lus, ${r.created} nouveaux` };
    } catch (e) {
      return { ok: false, error: `Échec : ${(e as Error).message}` };
    }
  }, ["/studio/sources"]);
}

export async function importSourceItem(itemId: number) {
  return act("catalog.edit", async (a) => {
    const sql = db();
    const [it] = await sql<{ id: number; title: string | null; summary: string | null; url: string | null; author: string | null; published_at: Date | null; raw: Record<string, unknown>; source_name: string; connector: string; status: string }[]>`
      SELECT i.id, i.title, i.summary, i.url, i.author, i.published_at, i.raw, s.name AS source_name, s.connector, i.status
      FROM source_items i JOIN sources s ON s.id = i.source_id WHERE i.id = ${itemId}`;
    if (!it) return { ok: false, error: "Élément introuvable." };
    if (it.status === "imported") return { ok: false, error: "Déjà importé." };
    const title = (it.title ?? "Sans titre").slice(0, 140);
    let slug = slugify(title);
    const [x] = await sql`SELECT 1 FROM refs WHERE slug = ${slug}`;
    if (x) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    const embed = typeof it.raw?.embed === "string" ? it.raw.embed : null;
    const license = typeof it.raw?.license === "string" ? it.raw.license : null;
    const [r] = await sql<{ id: string }[]>`
      INSERT INTO refs (slug, title, description, media_type, language, origin_label, origin_platform, era_start, era_end, origin_status,
        moderation_status, rights_status, license, external_url, embed_url, created_by)
      VALUES (${slug}, ${title}, ${it.summary ?? ""}, ${it.connector === "giphy" || it.connector === "tenor" ? "gif" : it.connector === "youtube" ? "video" : "image"},
        'fr', ${it.author ? `${it.source_name} (${it.author})` : it.source_name}, ${it.source_name},
        ${it.published_at ? new Date(it.published_at).getFullYear() : null}, ${it.published_at ? new Date(it.published_at).getFullYear() : null},
        'estimated', 'draft', ${license ? "licensed" : "link_only"}, ${license}, ${it.url}, ${embed}, ${a.id})
      RETURNING id`;
    if (it.url) await sql`INSERT INTO ref_sources (ref_id, url, label, kind, license, attribution, verified)
      VALUES (${r.id}, ${it.url}, ${it.source_name}, 'original', ${license}, ${it.author}, true)`;
    await sql`UPDATE source_items SET status = 'imported', ref_id = ${r.id} WHERE id = ${itemId}`;
    await reindexRef(r.id);
    await audit(a.id, "source.import", { type: "ref", id: r.id }, { item: itemId });
    return { ok: true, message: "Brouillon créé : complète-le avant publication", data: { id: r.id } };
  }, ["/studio/sources"]);
}

export async function ignoreSourceItem(itemId: number) {
  return act("catalog.edit", async () => {
    await db()`UPDATE source_items SET status = 'ignored' WHERE id = ${itemId}`;
    return { ok: true, message: "Élément ignoré" };
  }, ["/studio/sources"]);
}

// ───────────── Automatisations ─────────────
export async function toggleAutomation(id: number) {
  return act("automations.manage", async (a) => {
    const [r] = await db()<{ enabled: boolean }[]>`UPDATE automations SET enabled = NOT enabled, next_run_at = now() WHERE id = ${id} RETURNING enabled`;
    await audit(a.id, "automation.toggle", { type: "automation", id }, { enabled: r?.enabled });
    return { ok: true, message: r?.enabled ? "Automatisation activée" : "Automatisation suspendue" };
  }, ["/studio/automatisations"]);
}

export async function updateAutomation(id: number, form: FormData) {
  return act("automations.manage", async (a) => {
    const interval = z.coerce.number().int().min(5).max(43200).parse(form.get("interval"));
    await db()`UPDATE automations SET interval_minutes = ${interval}, alert_on_failure = ${form.get("alert") === "on"},
      next_run_at = least(next_run_at, now() + make_interval(mins => ${interval})) WHERE id = ${id}`;
    await audit(a.id, "automation.update", { type: "automation", id }, { interval });
    return { ok: true, message: "Planification enregistrée" };
  }, ["/studio/automatisations"]);
}

/** Exécution manuelle immédiate (dans la limite de 50 s), visible dans l'historique. */
export async function runAutomationNow(id: number) {
  return act("automations.manage", async (a) => {
    const [au] = await db()<{ job_kind: string; payload: Record<string, unknown>; name: string }[]>`SELECT job_kind, payload, name FROM automations WHERE id = ${id}`;
    if (!au) return { ok: false, error: "Automatisation introuvable." };
    const jobId = await enqueue(au.job_kind, au.payload, { automationId: id, dedupeKey: `auto:${id}` });
    if (!jobId) return { ok: false, error: "Une exécution est déjà en cours ou en attente." };
    await audit(a.id, "automation.run", { type: "automation", id });
    const start = Date.now();
    while (Date.now() - start < 50_000) {
      const [j] = await db()<{ status: string; last_error: string | null }[]>`SELECT status, last_error FROM jobs WHERE id = ${jobId}`;
      if (j.status === "done") return { ok: true, message: `« ${au.name} » terminée` };
      if (j.status === "failed") return { ok: false, error: `Échec : ${j.last_error}` };
      if (!(await runNextJob())) await new Promise((r) => setTimeout(r, 500));
    }
    return { ok: true, message: "Lancée : elle se poursuit en arrière-plan" };
  }, ["/studio/automatisations", "/studio"]);
}

export async function retryJob(jobId: number) {
  return act("automations.manage", async (a) => {
    await db()`UPDATE jobs SET status = 'queued', run_at = now(), attempts = 0, finished_at = NULL WHERE id = ${jobId} AND status = 'failed'`;
    await audit(a.id, "job.retry", { type: "job", id: jobId });
    return { ok: true, message: "Tâche remise en file" };
  }, ["/studio/automatisations"]);
}

// ───────────── Éditorial ─────────────
export async function addEditorialSlot(form: FormData) {
  return act("editorial.manage", async (a) => {
    const zone = z.enum(["home_hero", "home_picks", "home_collections", "explore_banner"]).parse(form.get("zone"));
    const target = String(form.get("target") ?? "").trim();
    const [r] = await db()<{ id: string }[]>`SELECT id FROM refs WHERE (slug = ${target} OR id::text = ${target}) AND moderation_status = 'published'`;
    if (!r) return { ok: false, error: "Référence publiée introuvable (indique l'identifiant de page, ex. this-is-fine)." };
    const starts = String(form.get("starts_at") ?? "") || null;
    const ends = String(form.get("ends_at") ?? "") || null;
    await db()`INSERT INTO editorial_slots (zone, ref_id, headline, starts_at, ends_at, position)
      VALUES (${zone}, ${r.id}, ${String(form.get("headline") ?? "") || null}, ${starts}, ${ends}, coalesce((SELECT max(position) + 1 FROM editorial_slots WHERE zone = ${zone}), 0))`;
    await audit(a.id, "editorial.add", { type: "ref", id: r.id }, { zone, starts, ends });
    return { ok: true, message: "Mise en avant programmée" };
  }, ["/studio/editorial", "/"]);
}

export async function removeEditorialSlot(id: number) {
  return act("editorial.manage", async (a) => {
    await db()`DELETE FROM editorial_slots WHERE id = ${id}`;
    await audit(a.id, "editorial.remove", { type: "slot", id });
    return { ok: true, message: "Mise en avant retirée" };
  }, ["/studio/editorial", "/"]);
}

export async function saveEditorialCollection(form: FormData) {
  return act("editorial.manage", async (a) => {
    const title = z.string().trim().min(2).max(80).parse(form.get("title"));
    const description = String(form.get("description") ?? "").slice(0, 500);
    const slugs = lines(form.get("refs"));
    const sticker = form.get("sticker") === "on";
    const id = String(form.get("id") ?? "");
    const sql = db();
    const colId = await sql.begin(async (tx) => {
      let cid = id;
      if (cid) {
        await tx`UPDATE collections SET title = ${title}, description = ${description || null}, is_sticker_pack = ${sticker}, updated_at = now() WHERE id = ${cid} AND is_editorial`;
        await tx`DELETE FROM collection_items WHERE collection_id = ${cid}`;
      } else {
        const [c] = await tx<{ id: string }[]>`INSERT INTO collections (owner_id, slug, title, description, visibility, is_editorial, is_sticker_pack)
          VALUES (NULL, ${`${slugify(title)}-${Date.now().toString(36)}`}, ${title}, ${description || null}, 'public', true, ${sticker}) RETURNING id`;
        cid = c.id;
      }
      for (const [i, s] of slugs.entries()) {
        await tx`INSERT INTO collection_items (collection_id, ref_id, position) SELECT ${cid}, id, ${i} FROM refs WHERE slug = ${s} ON CONFLICT DO NOTHING`;
      }
      await tx`UPDATE collections SET cover_ref_id = (SELECT ref_id FROM collection_items WHERE collection_id = ${cid} ORDER BY position LIMIT 1) WHERE id = ${cid}`;
      return cid;
    });
    await audit(a.id, id ? "editorial.collection_update" : "editorial.collection_create", { type: "collection", id: colId }, { title, count: slugs.length });
    return { ok: true, message: "Collection éditoriale enregistrée" };
  }, ["/studio/editorial", "/collections", "/"]);
}

export async function deleteEditorialCollection(id: string) {
  return act("editorial.manage", async (a) => {
    await db()`DELETE FROM collections WHERE id = ${id} AND is_editorial`;
    await audit(a.id, "editorial.collection_delete", { type: "collection", id });
    return { ok: true, message: "Collection supprimée" };
  }, ["/studio/editorial", "/collections", "/"]);
}

// ───────────── Publicité ─────────────
export async function addAdvertiser(form: FormData) {
  return act("ads.manage", async (a) => {
    const name = z.string().trim().min(2).max(100).parse(form.get("name"));
    const email = z.string().trim().email("E-mail invalide.").or(z.literal("")).parse(form.get("email") ?? "");
    await db()`INSERT INTO advertisers (name, contact_email, notes) VALUES (${name}, ${email || null}, ${String(form.get("notes") ?? "") || null})`;
    await audit(a.id, "ads.advertiser_add", { type: "advertiser", id: name });
    return { ok: true, message: "Annonceur ajouté" };
  }, ["/studio/publicites"]);
}

export async function addCampaign(form: FormData) {
  return act("ads.manage", async (a) => {
    const d = z
      .object({
        advertiser_id: z.coerce.number().int(),
        name: z.string().trim().min(2).max(100),
        placement: z.enum(["feed", "search_results", "ref_page", "explore_feed", "home_editorial"]),
        format: z.enum(["card", "banner"]),
        headline: z.string().trim().min(2).max(90),
        body: z.string().trim().max(200).optional(),
        url: z.string().trim().url("Lien de destination invalide."),
        starts_at: z.string().optional(),
        ends_at: z.string().optional(),
        budget: z.coerce.number().min(0).max(1_000_000).optional(),
        frequency_cap: z.coerce.number().int().min(1).max(50).default(3),
        languages: z.string().optional(),
        categories: z.string().optional(),
      })
      .parse(Object.fromEntries(form));
    const targeting: Record<string, string[]> = {};
    if (d.languages) targeting.languages = d.languages.split(",").map((s) => s.trim()).filter(Boolean);
    if (d.categories) targeting.categories = d.categories.split(",").map((s) => s.trim()).filter(Boolean);
    await db()`INSERT INTO ad_campaigns (advertiser_id, name, placement, format, creative, targeting, starts_at, ends_at, budget_cents, frequency_cap, status)
      VALUES (${d.advertiser_id}, ${d.name}, ${d.placement}, ${d.format}, ${db().json({ headline: d.headline, body: d.body ?? "", url: d.url })},
        ${db().json(targeting)}, ${d.starts_at || null}, ${d.ends_at || null}, ${d.budget ? Math.round(d.budget * 100) : null}, ${d.frequency_cap}, 'draft')`;
    await audit(a.id, "ads.campaign_add", { type: "campaign", id: d.name });
    return { ok: true, message: "Campagne créée en brouillon" };
  }, ["/studio/publicites"]);
}

export async function setCampaignStatus(id: number, status: "active" | "paused" | "ended" | "draft") {
  return act("ads.manage", async (a) => {
    await db()`UPDATE ad_campaigns SET status = ${status} WHERE id = ${id}`;
    await audit(a.id, "ads.campaign_status", { type: "campaign", id }, { status });
    return { ok: true, message: "Statut de campagne modifié" };
  }, ["/studio/publicites"]);
}

// ───────────── Double authentification ─────────────
export async function start2fa(): Promise<R<{ secret: string; qr: string }>> {
  try {
    const u = await assertUser();
    const secret = newTotpSecret();
    await db()`UPDATE users SET totp_secret = ${secret}, totp_enabled_at = NULL WHERE id = ${u.id}`;
    const uri = `otpauth://totp/${encodeURIComponent(`Trouve ta ref:${u.email}`)}?secret=${secret}&issuer=${encodeURIComponent("Trouve ta ref")}`;
    return { ok: true, data: { secret, qr: await QRCode.toDataURL(uri, { margin: 1, width: 220 }) } };
  } catch {
    return { ok: false, error: "Connecte-toi d'abord." };
  }
}

export async function confirm2fa(code: string): Promise<R> {
  const u = await assertUser().catch(() => null);
  if (!u) return { ok: false, error: "Connecte-toi d'abord." };
  const [row] = await db()<{ totp_secret: string | null; totp_enabled_at: Date | null }[]>`SELECT totp_secret, totp_enabled_at FROM users WHERE id = ${u.id}`;
  if (!row?.totp_secret) return { ok: false, error: "Commence par générer un code QR." };
  if (!verifyTotp(row.totp_secret, code)) return { ok: false, error: "Code incorrect. Vérifie l'heure de ton téléphone et réessaie." };
  if (!row.totp_enabled_at) await db()`UPDATE users SET totp_enabled_at = now() WHERE id = ${u.id}`;
  await db()`UPDATE sessions SET studio_verified_at = now() WHERE id = ${u.sessionId}`;
  await audit(u.id, row.totp_enabled_at ? "auth.2fa_verified" : "auth.2fa_enabled");
  revalidatePath("/studio");
  return { ok: true, message: row.totp_enabled_at ? "Session du studio validée pour 12 h" : "Double authentification activée" };
}

export async function closeContact(id: string) {
  return act("reports.handle", async (a) => {
    await db()`UPDATE contact_messages SET status = 'done', handled_at = now() WHERE id = ${uuid.parse(id)}`;
    await audit(a.id, "contact.close", { type: "contact", id }, {}, a.ipHash);
    return { ok: true as const, message: "Marqué comme traité." };
  }, ["/studio/messages"]);
}
