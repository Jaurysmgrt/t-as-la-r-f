import { after } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RefActions } from "@/components/client/RefActions";
import { RefCard, RefWall } from "@/components/RefCard";
import { Sponsored } from "@/components/Sponsored";
import { pickAd } from "@/server/ads";
import { MediaStage } from "@/components/client/MediaStage";
import { currentUser } from "@/server/auth";
import { eraLabel, getRefBySlug, MEDIA_LABELS, RELATION_LABELS, eraTone } from "@/server/catalog/queries";
import { db } from "@/server/db";
import { can } from "@/server/permissions";
import { similarRefs } from "@/server/search/engine";
import { mediaUrl, nbsp } from "@/lib/format";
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
      siteName: "Trouve ta ref",
      locale: "fr_FR",
      type: "article",
      title: ref.title,
      description: ref.description.slice(0, 160),
      images: [{ url: ref.primary_media_id ? mediaUrl(ref.primary_media_id, "thumb") : ref.thumb_url ?? `/api/og/${ref.slug}` }],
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
  link_only: "La vidéo ou l'image vient de sa plateforme d'origine, on ne la stocke pas.",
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
  // Compté après l'envoi de la page : la fiche s'affiche sans attendre ces écritures
  after(async () => {
    const [seen] = await db()`SELECT 1 FROM events WHERE kind = 'view' AND ref_id = ${ref.id} AND visitor_hash = ${visitor} AND created_at > now() - interval '1 day' LIMIT 1`;
    if (!seen) {
      await db()`INSERT INTO events (kind, ref_id, user_id, visitor_hash) VALUES ('view', ${ref.id}, ${user?.id ?? null}, ${visitor})`;
      await db()`UPDATE refs SET views = views + 1 WHERE id = ${ref.id}`;
    }
  });

  const [similar, favRow, refAd] = await Promise.all([
    similarRefs(ref.id, 12),
    user ? db()`SELECT 1 FROM favorites WHERE user_id = ${user.id} AND ref_id = ${ref.id}` : Promise.resolve([]),
    pickAd("ref_page", { lang: ref.language, category: ref.categories[0]?.slug, visitor }),
  ]);

  const terms = (k: string) => ref.terms.filter((t) => t.kind === k).map((t) => t.term);
  const quotes = terms("quote");
  const era = eraLabel(ref.era_start, ref.era_end);
  const canDownload = ["licensed", "user_owned"].includes(ref.rights_status);
  const hasMedia = !!ref.primary_media_id && ref.rights_status !== "takedown";
  const anyMedia = hasMedia || !!ref.embed_url || !!ref.thumb_url || !!ref.preview_url;
  const same = (a: string, b: string) => a.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "") === b.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "");
  // Pas trois fois la même phrase : on ne liste que les répliques qui ne sont ni le titre ni la légende de la scène
  const extraQuotes = quotes.filter((q, i) => !same(q, ref.title) && !(i === 0 && !anyMedia));
  const infoText = [
    ref.title,
    ref.description,
    quotes.length ? `Réplique : « ${quotes[0]} »` : null,
    ref.origin_label ? `Origine : ${ref.origin_label}${era ? ` (${era})` : ""}${ref.origin_status !== "confirmed" ? " — à vérifier" : ""}` : null,
    `${process.env.APP_URL ?? ""}/ref/${ref.slug}`,
  ]
    .filter(Boolean)
    .join("\n");

  const variants = ref.relations.filter((r) => r.kind !== "related" && r.kind !== "same_origin");
  const related = ref.relations.filter((r) => r.kind === "related" || r.kind === "same_origin");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": !anyMedia ? (ref.media_type === "text" ? "Quotation" : "CreativeWork") : ref.media_type === "video" ? "VideoObject" : "ImageObject",
    ...(hasMedia || ref.thumb_url ? { thumbnailUrl: hasMedia ? `${process.env.APP_URL ?? ""}${mediaUrl(ref.primary_media_id!, "thumb")}` : ref.thumb_url } : {}),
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
          ) : ref.embed_url || ref.thumb_url || ref.preview_url ? (
            <MediaStage title={ref.title} embedUrl={ref.embed_url} thumbUrl={ref.thumb_url} previewUrl={ref.preview_url} provider={ref.embed_provider} credit={ref.attribution} />
          ) : (
            <div className="fiche-meme stage-meme" data-tone={eraTone(ref.era_start)}>
              <span className="meme-text">{nbsp(quotes[0] ?? ref.title)}</span>
            </div>
          )}
        </div>
        </div>

        <div className="stack" style={{ display: "grid", gap: "var(--s-5)" }}>
          <header style={{ display: "grid", gap: "var(--s-3)" }}>
            <p className="ref-meta">
              {anyMedia && <span>{MEDIA_LABELS[ref.media_type]}</span>}
              {era && <span>{era}</span>}
              {ref.categories.slice(0, 2).map((c) => (
                <Link key={c.slug} href={`/explorer/${c.slug}`}>{c.name}</Link>
              ))}
            </p>
            <h1 className="ref-title">{nbsp(ref.title)}</h1>
            <p className="ref-desc">{nbsp(ref.description)}</p>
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

          {extraQuotes.length > 0 && (
            <section className="stack">
              <h2 className="ref-h">Ce qu&apos;on y entend</h2>
              {extraQuotes.map((q) => (
                <p key={q} className="quote-block">« {q} »</p>
              ))}
            </section>
          )}

          <section className="stack">
            <h2 className="ref-h">Origine</h2>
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

          <Sponsored ad={refAd} slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_BOX} />

          {(terms("alias").length > 0 || terms("work").length > 0 || terms("character").length > 0) && (
            <section className="stack">
              <h2 className="ref-h">Aussi connue comme</h2>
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
              <h2 className="ref-h">Quand l&apos;utiliser</h2>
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
              <h2 className="ref-h">Transcription</h2>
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
            <h2 className="ref-h">Sources et droits</h2>
            {!anyMedia && ref.sources.length === 0 ? (
              <p className="small muted">
                Pas encore d&apos;image, d&apos;extrait ni de source pour cette réf. Tu en as une ?{" "}
                <Link href={`/proposer?ref=${ref.slug}`}>Propose-la</Link>.
              </p>
            ) : ref.sources.length > 0 ? (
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
              <p className="small muted">Pas encore de source pour cette réf.</p>
            )}
            <p className="small muted">
              {anyMedia && RIGHTS_LABEL[ref.rights_status] ? `${RIGHTS_LABEL[ref.rights_status]} ` : ""}Tu es l&apos;ayant droit ? <Link href="/droits">Demander un retrait</Link>.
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
          <RefWall items={[...related.map((r) => r.ref), ...similar.filter((s) => !related.some((r) => r.ref.id === s.id))].slice(0, 12)} />
        </section>
      )}
    </div>
  );
}
