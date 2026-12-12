import { NextResponse, type NextRequest } from "next/server";
import sharp from "sharp";
import { dhash, sniffMime } from "@/server/media/process";
import { search, searchByDhash, logSearch } from "@/server/search/engine";
import { rateLimit, visitorHash } from "@/server/security";
import { execFile } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

async function ocrText(buf: Buffer): Promise<string | null> {
  const dir = await mkdtemp(join(tmpdir(), "tlr-q-"));
  try {
    const p = join(dir, "q.png");
    await sharp(buf, { animated: false }).greyscale().resize({ width: 1400, withoutEnlargement: true }).png().toFile(p);
    const { stdout } = await run("tesseract", [p, "stdout", "-l", "fra+eng", "--psm", "11"], { timeout: 15_000 });
    const t = stdout.replace(/[^\p{L}\p{N}'’ ]+/gu, " ").replace(/\s+/g, " ").trim();
    return t.split(" ").filter((w) => w.length > 2).length >= 2 ? t.slice(0, 200) : null;
  } catch {
    return null;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/**
 * Recherche par image : empreinte perceptuelle (images identiques ou recadrées/compressées)
 * + texte lu dans l'image (OCR) pour retrouver une réplique incrustée. L'image envoyée n'est pas conservée.
 */
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const visitor = visitorHash(ip, req.headers.get("user-agent"));
  if (!(await rateLimit(`imgsearch:${visitor}`, 20, 600))) {
    return NextResponse.json({ error: "Trop de recherches par image d'un coup. Patiente quelques minutes." }, { status: 429 });
  }
  const form = await req.formData().catch(() => null);
  const file = form?.get("image");
  if (!(file instanceof File)) return NextResponse.json({ error: "Ajoute une image." }, { status: 400 });
  if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: "Image trop lourde (10 Mo maximum)." }, { status: 413 });
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniffMime(buf);
  if (!mime || !mime.startsWith("image/")) return NextResponse.json({ error: "Ce fichier n'est pas une image reconnue (JPEG, PNG, WebP, GIF, AVIF)." }, { status: 415 });

  try {
    const hash = await dhash(buf);
    const [visual, text] = await Promise.all([searchByDhash(hash, 12), ocrText(buf)]);
    const textual = text ? await search(text, {}, 1, 12) : null;
    if (textual) await logSearch(textual, visitor, "image_ocr");
    return NextResponse.json({
      visual: visual.map((v) => ({ ...v, why: [v.distance <= 6 ? "Image quasi identique" : "Image ressemblante"] })),
      ocr: text,
      textual: textual?.hits ?? [],
    });
  } catch {
    return NextResponse.json({ error: "Impossible de lire cette image. Essaie une capture d'écran en PNG ou JPEG." }, { status: 422 });
  }
}
