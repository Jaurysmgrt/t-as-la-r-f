import { embedPendingRefs } from "./ai/embeddings";
import { raiseAlert } from "./audit";
import { reindexAll, reindexRef } from "./catalog/indexing";
import { fetchSource, MissingCredentials } from "./connectors";
import { db } from "./db";
import { runQualityScan } from "./quality";
import { transcribeVideo } from "./media/tools";
import { storage } from "./storage";
import { computeTrends } from "./trends";

/**
 * File de tâches en base (pas de service externe) : fonctionne avec le worker
 * (`npm run worker`) ou avec l'appel programmé /api/cron/tick sur un hébergement serverless.
 */
type Handler = (payload: Record<string, unknown>, log: (m: string) => void) => Promise<unknown>;

export async function syncSource(sourceId: number, log: (m: string) => void = () => {}) {
  const sql = db();
  const [s] = await sql<{ id: number; slug: string; connector: string; config: Record<string, unknown>; requires_key: string | null; name: string }[]>`
    SELECT id, slug, connector, config, requires_key, name FROM sources WHERE id = ${sourceId}`;
  if (!s) throw new Error("Source introuvable");
  const [run] = await sql<{ id: number }[]>`INSERT INTO sync_runs (source_id) VALUES (${s.id}) RETURNING id`;
  try {
    const items = await fetchSource(s);
    let created = 0;
    for (const it of items) {
      const r = await sql`INSERT INTO source_items (source_id, external_id, url, title, summary, media_url, author, published_at, raw)
        VALUES (${s.id}, ${it.external_id.slice(0, 300)}, ${it.url}, ${it.title?.slice(0, 500) ?? null}, ${it.summary}, ${it.media_url}, ${it.author?.slice(0, 200) ?? null},
          ${it.published_at && !isNaN(+it.published_at) ? it.published_at : null}, ${sql.json((it.raw ?? {}) as never)})
        ON CONFLICT (source_id, external_id) DO NOTHING RETURNING id`;
      created += r.length;
    }
    await sql`UPDATE sync_runs SET finished_at = now(), status = 'ok', fetched = ${items.length}, created = ${created} WHERE id = ${run.id}`;
    await sql`UPDATE sources SET status = 'ok', last_sync_at = now(), last_error = NULL WHERE id = ${s.id}`;
    log(`${s.name} : ${items.length} éléments lus, ${created} nouveaux`);
    return { fetched: items.length, created };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await sql`UPDATE sync_runs SET finished_at = now(), status = 'error', error = ${msg} WHERE id = ${run.id}`;
    await sql`UPDATE sources SET status = ${e instanceof MissingCredentials ? "missing_credentials" : "error"}, last_error = ${msg}, last_sync_at = now() WHERE id = ${s.id}`;
    throw e;
  }
}

const handlers: Record<string, Handler> = {
  async "sources.sync_due"(_, log) {
    const due = await db()<{ id: number }[]>`
      SELECT id FROM sources WHERE enabled AND connector <> 'manual'
        AND (last_sync_at IS NULL OR last_sync_at < now() - make_interval(mins => sync_interval_minutes))`;
    const out: Record<number, unknown> = {};
    for (const { id } of due) {
      try {
        out[id] = await syncSource(id, log);
      } catch (e) {
        out[id] = { error: e instanceof Error ? e.message : String(e) };
        log(`Source ${id} en erreur : ${(e as Error).message}`);
      }
    }
    if (!due.length) log("Aucune source à synchroniser.");
    return out;
  },
  async "sources.sync_one"(p, log) {
    return syncSource(Number(p.sourceId), log);
  },
  async "trends.compute"(_, log) {
    const r = await computeTrends();
    log(`${r.examined} signaux examinés, ${r.stored} tendances mises à jour`);
    return r;
  },
  async "quality.scan"(p, log) {
    const r = await runQualityScan({ checkLinks: p.checkLinks !== false });
    log(`${r.total} problèmes détectés`);
    if (r.byKind.dead_link) await raiseAlert("warning", `${r.byKind.dead_link} lien(s) de source mort(s)`, { job: "quality.scan" });
    return r;
  },
  async "embeddings.index"(_, log) {
    const r = await embedPendingRefs();
    log(r.skipped ?? `${r.embedded} références indexées`);
    return r;
  },
  async "catalog.reindex"(p, log) {
    if (p.refId) {
      await reindexRef(String(p.refId));
      return { reindexed: 1 };
    }
    const n = await reindexAll();
    log(`${n} références réindexées`);
    return { reindexed: n };
  },
  /** Transcription automatique (Whisper local, gratuit) d'une vidéo, indexée par la recherche. */
  async "media.transcribe"(p, log) {
    const refId = String(p.refId);
    const [m] = await db()<{ id: string; storage_key: string; mime: string; language: string }[]>`
      SELECT m.id, m.storage_key, m.mime, r.language FROM refs r JOIN media m ON m.id = coalesce(${(p.mediaId as string) ?? null}::uuid, r.primary_media_id)
      WHERE r.id = ${refId} AND m.kind = 'video'`;
    if (!m) {
      log("Aucune vidéo à transcrire.");
      return { segments: 0 };
    }
    const buf = await storage().get(m.storage_key);
    if (!buf) throw new Error("Fichier vidéo introuvable dans le stockage.");
    const segs = await transcribeVideo(buf, m.mime === "video/webm" ? "webm" : "mp4", m.language);
    await db().begin(async (tx) => {
      await tx`DELETE FROM transcripts WHERE ref_id = ${refId} AND source = 'asr'`;
      for (const sgm of segs) {
        await tx`INSERT INTO transcripts (ref_id, start_ms, end_ms, text, source) VALUES (${refId}, ${sgm.startMs}, ${sgm.endMs}, ${sgm.text.slice(0, 1000)}, 'asr')`;
      }
    });
    await reindexRef(refId);
    log(`${segs.length} segment(s) transcrit(s)`);
    return { segments: segs.length, text: segs.map((x) => x.text).join(" ").slice(0, 300) };
  },
  async "maintenance.cleanup"(_, log) {
    const sql = db();
    const [ret] = await sql<{ value: { search_log: number; events: number; audit_log: number } }[]>`SELECT value FROM settings WHERE key = 'retention_days'`;
    const r = ret?.value ?? { search_log: 180, events: 395, audit_log: 730 };
    const counts = {
      sessions: (await sql`DELETE FROM sessions WHERE expires_at < now() OR last_seen_at < now() - interval '30 days' RETURNING 1`).length,
      tokens: (await sql`DELETE FROM email_tokens WHERE expires_at < now() - interval '1 day' RETURNING 1`).length,
      search_log: (await sql`DELETE FROM search_log WHERE created_at < now() - make_interval(days => ${r.search_log}) RETURNING 1`).length,
      events: (await sql`DELETE FROM events WHERE created_at < now() - make_interval(days => ${r.events}) RETURNING 1`).length,
      audit_log: (await sql`DELETE FROM audit_log WHERE created_at < now() - make_interval(days => ${r.audit_log}) RETURNING 1`).length,
      rate_limits: (await sql`DELETE FROM rate_limits WHERE window_start < now() - interval '2 days' RETURNING 1`).length,
      jobs: (await sql`DELETE FROM jobs WHERE finished_at < now() - interval '30 days' RETURNING 1`).length,
      contact_messages: (await sql`DELETE FROM contact_messages WHERE created_at < now() - interval '1 year' RETURNING 1`).length,
      embedding_cache: (await sql`DELETE FROM embedding_cache WHERE created_at < now() - interval '90 days' RETURNING 1`).length,
    };
    log(Object.entries(counts).map(([k, v]) => `${k}: ${v}`).join(", "));
    return counts;
  },
};

export const JOB_KINDS = Object.keys(handlers);

export async function enqueue(kind: string, payload: Record<string, unknown> = {}, opts: { automationId?: number; dedupeKey?: string; runAt?: Date } = {}) {
  if (!handlers[kind]) throw new Error(`Tâche inconnue : ${kind}`);
  const rows = await db()<{ id: number }[]>`
    INSERT INTO jobs (kind, payload, automation_id, dedupe_key, run_at)
    VALUES (${kind}, ${db().json(payload as never)}, ${opts.automationId ?? null}, ${opts.dedupeKey ?? null}, ${opts.runAt ?? new Date()})
    ON CONFLICT (dedupe_key) WHERE status IN ('queued','running') DO NOTHING RETURNING id`;
  return rows[0]?.id ?? null;
}

/** Planifie les automatisations arrivées à échéance. */
export async function scheduleDueAutomations(): Promise<number> {
  const due = await db()<{ id: number; job_kind: string; payload: Record<string, unknown>; interval_minutes: number }[]>`
    UPDATE automations SET next_run_at = now() + make_interval(mins => interval_minutes)
    WHERE enabled AND (next_run_at IS NULL OR next_run_at <= now())
    RETURNING id, job_kind, payload, interval_minutes`;
  for (const a of due) await enqueue(a.job_kind, a.payload, { automationId: a.id, dedupeKey: `auto:${a.id}` });
  return due.length;
}

/** Prend et exécute une tâche (verrou SKIP LOCKED : plusieurs workers possibles). */
export async function runNextJob(): Promise<boolean> {
  const sql = db();
  const [job] = await sql<{ id: number; kind: string; payload: Record<string, unknown>; attempts: number; max_attempts: number; automation_id: number | null }[]>`
    UPDATE jobs SET status = 'running', locked_at = now(), started_at = now(), attempts = attempts + 1
    WHERE id = (
      SELECT id FROM jobs WHERE (status = 'queued' AND run_at <= now())
        OR (status = 'running' AND locked_at < now() - interval '15 minutes')
      ORDER BY run_at LIMIT 1 FOR UPDATE SKIP LOCKED
    ) RETURNING id, kind, payload, attempts, max_attempts, automation_id`;
  if (!job) return false;
  const logs: string[] = [];
  const log = (m: string) => logs.push(`${new Date().toISOString().slice(11, 19)} ${m}`.slice(0, 500));
  try {
    const result = await handlers[job.kind](job.payload, log);
    await sql`UPDATE jobs SET status = 'done', finished_at = now(), result = ${sql.json((result ?? null) as never)}, logs = ${logs}, last_error = NULL WHERE id = ${job.id}`;
    if (job.automation_id) await sql`UPDATE automations SET last_run_at = now(), last_status = 'ok' WHERE id = ${job.automation_id}`;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    log(`Erreur : ${msg}`);
    const retry = job.attempts < job.max_attempts && !(e instanceof MissingCredentials);
    await sql`UPDATE jobs SET status = ${retry ? "queued" : "failed"}, last_error = ${msg}, logs = ${logs},
      run_at = now() + make_interval(mins => ${2 ** job.attempts}), finished_at = ${retry ? null : new Date()} WHERE id = ${job.id}`;
    if (!retry && job.automation_id) {
      const [a] = await sql<{ name: string; alert_on_failure: boolean }[]>`UPDATE automations SET last_run_at = now(), last_status = 'error' WHERE id = ${job.automation_id} RETURNING name, alert_on_failure`;
      if (a?.alert_on_failure) await raiseAlert("error", `Automatisation « ${a.name} » en échec : ${msg}`, { jobId: job.id });
    }
  }
  return true;
}

/** Un passage complet : planification puis exécution de quelques tâches dans un budget de temps. */
export async function tick(maxMs = 25_000, maxJobs = 10) {
  const scheduled = await scheduleDueAutomations();
  const start = Date.now();
  let ran = 0;
  while (ran < maxJobs && Date.now() - start < maxMs && (await runNextJob())) ran++;
  return { scheduled, ran };
}
