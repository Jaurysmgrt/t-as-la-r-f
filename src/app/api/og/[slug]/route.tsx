import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { db } from "@/server/db";

const TONES: Record<number, string> = { 1: "#c2389e", 2: "#9b4dff", 3: "#6236ff", 4: "#3d4bff", 5: "#1793ff", 6: "#2a2f7a" };
const tone = (y: number | null) => (!y ? 6 : y < 2000 ? 1 : y < 2010 ? 2 : y < 2015 ? 3 : y < 2020 ? 4 : 5);
let font: Promise<Buffer> | null = null;

/**
 * Image d'aperçu pour les partages (WhatsApp, iMessage, réseaux) : la réplique en légende
 * façon mème sur la couleur de son époque. « site » donne l'image générique du site.
 */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  font ??= readFile(join(process.cwd(), "assets/fonts/anton.woff"));
  let caption = "Trouve ta ref";
  let sub = "Décris le meme, on le retrouve";
  let bg = TONES[4];
  if (slug !== "site") {
    const [r] = await db()<{ title: string; era_start: number | null; quote: string | null }[]>`
      SELECT r.title, r.era_start,
        (SELECT t.term FROM ref_terms t WHERE t.ref_id = r.id AND t.kind = 'quote' ORDER BY t.id LIMIT 1) AS quote
      FROM refs r WHERE r.slug = ${slug} AND r.moderation_status = 'published'`;
    if (r) {
      caption = r.quote ?? r.title;
      sub = r.quote ? r.title : "Trouve ta ref";
      bg = TONES[tone(r.era_start)];
    }
  }
  const size = caption.length > 70 ? 64 : caption.length > 36 ? 88 : 120;
  const outline = "4px 4px 0 #000, -4px 4px 0 #000, 4px -4px 0 #000, -4px -4px 0 #000, 0 4px 0 #000, 4px 0 0 #000, 0 -4px 0 #000, -4px 0 0 #000";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "60px 80px", background: `radial-gradient(120% 90% at 20% 0%, rgba(255,255,255,0.18), transparent 60%), ${bg}`, fontFamily: "Anton" }}>
        <div style={{ display: "flex", textAlign: "center", color: "#fff", fontSize: size, lineHeight: 1.12, textTransform: "uppercase", textShadow: outline }}>{caption.slice(0, 140)}</div>
        <div style={{ position: "absolute", bottom: 40, left: 60, right: 60, display: "flex", justifyContent: "space-between", color: "rgba(255,255,255,0.9)", fontSize: 32, letterSpacing: 1 }}>
          <span>{sub.slice(0, 60)}</span>
          <span>TROUVE TA REF</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: [{ name: "Anton", data: await font, weight: 400, style: "normal" }], headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" } },
  );
}
