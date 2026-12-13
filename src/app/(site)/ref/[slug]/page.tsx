import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RefActions } from "@/components/client/RefActions";
import { RefCard } from "@/components/RefCard";
import { currentUser } from "@/server/auth";
import { eraLabel, getRefBySlug, LANG_LABELS, MEDIA_LABELS, RELATION_LABELS, eraTone } from "@/server/catalog/queries";
import { db } from "@/server/db";
import { can } from "@/server/permissions";
import { similarRefs } from "@/server/search/engine";
import { mediaUrl } from "@/lib/format";
import { currentVisitor } from "@/server/visitor";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const ref = await getRefBySlug((await params).slug);
  if (!ref) return { title: "Référence introuvable" };
  return {
    title: ref.title,
    description: ref.description.slice(0, 160),
    openGraph: {
      title: ref.title,
      description: ref.description.slice(0, 160),
      images: ref.primary_media_id ? [{ url: mediaUrl(ref.primary_media_id, "thumb") }] : undefined,
    },
    alternates: { canonical: `/ref/${ref.slug}` },
  };
}

const ORIGIN_LABEL = {
  confirmed: "Origine documentée",
  estimated: "Origine estimée, à vérifier",
  unknown: "Origine inconnue",
} as const;

const RIGHTS_LABEL: Record<string, string> = {
  link_only: "Média non hébergé ici : la fiche renvoie vers les sources.",
  licensed: "Média hébergé sous licence.",
  user_owned: "Média fourni par son auteur.",
  fair_use_review: "Média en cours de vérification des droits.",
  takedown: "Média retiré à la demande de l'ayant droit.",
};

export default async function RefPage({ params }: { params: Params }) {
  const { slug } = await params;
  const user = await currentUser();
  const staff = can(user?.role, "catalog.edit");
  const ref = await getRefBySlug(slug, staff);
  if (!ref) notFound();

  // Une consultation comptée par visiteur et par jour (indicateur fiable, pas gonflé par les rechargements)
  const visitor = await currentVisitor();
  const [seen] = await db()`SELECT 1 FROM events WHERE kind = 'view' AND ref_id = ${ref.id} AND visitor_hash = ${visitor} AND created_at > now() - interval '1 day' LIMIT 1`;
  if (!seen) {
    await db()`INSERT INTO events (kind, ref_id, user_id, visitor_hash) VALUES ('view', ${ref.id}, ${user?.id ?? null}, ${visitor})`;
    await db()`UPDATE refs SET views = views + 1 WHERE id = ${ref.id}`;
  }

  const [similar, favRow] = await Promise.all([
    similarRefs(ref.id, 12),
    user ? db()`SELECT 1 FROM favorites WHERE user_id = ${user.id} AND ref_id = ${ref.id}` : Promise.resolve([]),
  ]);

  const terms = (k: string) => ref.terms.filter((t) => t.kind === k).map((t) => t.term);
  const quotes = terms("quote");
  const era = eraLabel(ref.era_start, ref.era_end);
  const canDownload = ["licensed", "user_owned"].includes(ref.rights_status);
  const hasMedia = !!ref.primary_media_id && ref.rights_status !== "takedown";
  const infoText = [
    ref.title,
    ref.description,
    quotes.length ? `Réplique : « ${quotes[0]} »` : null,
    ref.origin_label ? `Origine : ${ref.origin_label}${era ? ` (${era})` : ""}${ref.origin_status !== "confirmed" ? " — à vérifier" : ""}` : null,
    `${process.env.APP_URL ?? ""}/ref/${ref.slug}`,
  ]
    .filter(Boolean)
    .join("\n");

  const variants = ref.relations.filter((r) => r.kind !== "related" && r.kind !== "same_origin");
  const related = ref.relations.filter((r) => r.kind === "related" || r.kind === "same_origin");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": ref.media_type === "video" ? "VideoObject" : ref.media_type === "text" ? "Quotation" : "ImageObject",
    name: ref.title,
    description: ref.description,
    inLanguage: ref.language,
    url: `${process.env.APP_URL ?? ""}/ref/${ref.slug}`,
  };

  return (
    <div className="container">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {ref.moderation_status !== "published" && (
        <p className="callout callout-lemon" style={{ marginTop: 24 }}>
          Brouillon visible par l&apos;équipe uniquement (statut : {ref.moderation_status}).
        </p>
      )}
      <article className="ref-layout">
        <div>
        <div className="ref-stage" data-tone={eraTone(ref.era_start)} style={{ viewTransitionName: `ref-${ref.slug}` }}>
          {hasMedia && ref.media_kind === "video" ? (
            <video src={mediaUrl(ref.primary_media_id!, "original")} poster={mediaUrl(ref.primary_media_id!, "poster")} controls playsInline preload="metadata" />
          ) : hasMedia ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mediaUrl(ref.primary_media_id!, ref.media_kind === "gif" ? "original" : "original")} alt={`${ref.title} : ${ref.description}`} width={ref.width ?? undefined} height={ref.height ?? undefined} />
          ) : ref.embed_url ? (
            <iframe src={ref.embed_url} title={ref.title} style={{ width: "100%", aspectRatio: ref.embed_provider === "tiktok" ? "9 / 16" : ref.embed_provider === "giphy" || ref.embed_provider === "tenor" ? "1 / 1" : "16 / 9", maxHeight: "78vh", border: 0 }} allow="encrypted-media; picture-in-picture" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-popups allow-presentation" />
          ) : ref.preview_url || ref.thumb_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ref.preview_url ?? ref.thumb_url ?? ""} alt={`${ref.title} : ${ref.description}`} referrerPolicy="no-referrer" />
          ) : (
            <div className={`fiche-quote`} style={{ background: `var(--tone-${eraTone(ref.era_start)})` }}>
              {quotes[0] ? <q>{quotes[0]}</q> : <span>{ref.title}</span>}
            </div>
          )}
        </div>
          {!hasMedia && (ref.embed_url || ref.thumb_url) && (
            <p className="small faint" style={{ marginTop: 10 }}>
              Média affiché depuis la plateforme d&apos;origine{ref.attribution ? ` (${ref.attribution})` : ""}, sans copie sur nos serveurs.
              {ref.external_url && <> <a href={ref.external_url} target="_blank" rel="noopener noreferrer">Voir l&apos;original</a>.</>}
            </p>
          )}
          {!hasMedia && !ref.embed_url && !ref.thumb_url && (
            <p className="small faint" style={{ marginTop: 10 }}>
              Pas encore de média hébergé pour cette référence. Tu as une image ou un extrait dont tu détiens les droits ?{" "}
              <Link href={`/proposer?ref=${ref.slug}`}>Propose-le</Link>.
            </p>
          )}
        </div>

        <div className="stack" style={{ display: "grid", gap: "var(--s-5)" }}>
          <header style={{ display: "grid", gap: "var(--s-3)" }}>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <span className="tag">{MEDIA_LABELS[ref.media_type]}</span>
              {era && <span className="tag">{era}</span>}
              <span className="tag">{LANG_LABELS[ref.language] ?? ref.language}</span>
              {ref.categories.map((c) => (
                <Link key={c.slug} href={`/explorer/${c.slug}`} className="tag" style={{ textDecoration: "none" }}>
                  {c.name}
                </Link>
              ))}
            </div>
            <h1 className="ref-title">{ref.title}</h1>
            <p style={{ fontSize: "var(--t-lg)" }}>{ref.description}</p>
          </header>

          <RefActions
            refId={ref.id}
            slug={ref.slug}
            title={ref.title}
            mediaId={hasMedia ? ref.primary_media_id : null}
            mediaKind={ref.media_kind}
            canDownload={canDownload}
            isSticker={ref.is_sticker}
            isFavorite={favRow.length > 0}
            loggedIn={!!user}
            infoText={infoText}
          />
          {staff && (
            <Link href={`/studio/catalogue/${ref.id}`} className="small">
              Modifier dans le studio
            </Link>
          )}

          {quotes.length > 0 && (
            <section className="stack">
              <h2 style={{ fontSize: "var(--t-lg)" }}>Ce qu&apos;on y entend</h2>
              {quotes.map((q) => (
                <p key={q} className="quote-block">« {q} »</p>
              ))}
            </section>
          )}

          <section className="stack">
            <h2 style={{ fontSize: "var(--t-lg)" }}>Origine</h2>
            <dl className="facts">
              <dt>Source</dt>
              <dd>{ref.origin_label ?? "Non renseignée"}</dd>
              {era && (
                <>
                  <dt>Période</dt>
                  <dd>{era}</dd>
                </>
              )}
              {ref.origin_platform && (
                <>
                  <dt>Diffusion</dt>
                  <dd>{ref.origin_platform}</dd>
                </>
              )}
              <dt>Fiabilité</dt>
              <dd>
                <span className={`tag ${ref.origin_status !== "confirmed" ? "tag-estimate" : ""}`}>{ORIGIN_LABEL[ref.origin_status]}</span>
                {ref.metadata_status === "ai_suggested" && <span className="tag tag-estimate" style={{ marginLeft: 6 }}>Description générée automatiquement</span>}
              </dd>
            </dl>
            {ref.context && <p className="muted">{ref.context}</p>}
          </section>

          {(terms("alias").length > 0 || terms("work").length > 0 || terms("character").length > 0) && (
            <section className="stack">
              <h2 style={{ fontSize: "var(--t-lg)" }}>Aussi connue comme</h2>
              <div className="termlist">
                {[...terms("alias"), ...terms("work"), ...terms("character"), ...terms("person")].map((t) => (
                  <Link key={t} className="chip" href={`/recherche?q=${encodeURIComponent(t)}`}>
                    {t}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {(terms("emotion").length > 0 || terms("situation").length > 0) && (
            <section className="stack">
              <h2 style={{ fontSize: "var(--t-lg)" }}>Quand l&apos;utiliser</h2>
              <div className="termlist">
                {[...terms("emotion"), ...terms("situation")].map((t) => (
                  <Link key={t} className="chip" href={`/recherche?q=${encodeURIComponent(t)}`}>
                    {t}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {ref.transcripts.length > 0 && (
            <section className="stack">
              <h2 style={{ fontSize: "var(--t-lg)" }}>Transcription</h2>
              <ol className="small" style={{ paddingLeft: 18 }}>
                {ref.transcripts.map((t, i) => (
                  <li key={i}>
                    {t.start_ms != null && <span className="faint">{(t.start_ms / 1000).toFixed(1)} s · </span>}
                    {t.text}
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className="stack">
            <h2 style={{ fontSize: "var(--t-lg)" }}>Sources et droits</h2>
            {ref.sources.length > 0 ? (
              <ul className="small" style={{ paddingLeft: 18 }}>
                {ref.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} rel="nofollow noopener noreferrer" target="_blank">
                      {s.label ?? new URL(s.url).hostname}
                    </a>
                    {s.license && <span className="faint"> — {s.license}</span>}
                    {s.attribution && <span className="faint"> — {s.attribution}</span>}
                    {!s.verified && <span className="faint"> (non vérifiée)</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="small muted">Aucune source liée pour l&apos;instant.</p>
            )}
            <p className="small muted">
              {RIGHTS_LABEL[ref.rights_status] ?? ""} Tu es l&apos;ayant droit ? <Link href="/droits">Demande de retrait</Link>.
            </p>
          </section>
        </div>
      </article>

      {variants.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Variantes</h2>
          </div>
          <div className="rail">
            {variants.map((v) => (
              <div key={v.ref.id} style={{ display: "grid", gap: 6 }}>
                <span className="tag" style={{ justifySelf: "start" }}>{RELATION_LABELS[v.kind]}</span>
                <RefCard r={v.ref} />
              </div>
            ))}
          </div>
        </section>
      )}

      {(related.length > 0 || similar.length > 0) && (
        <section className="section">
          <div className="section-head">
            <h2>Dans le même esprit</h2>
          </div>
          <div className="wall">
            {[...related.map((r) => r.ref), ...similar.filter((s) => !related.some((r) => r.ref.id === s.id))].slice(0, 12).map((r) => (
              <RefCard key={r.id} r={r} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
