import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import { db } from "../db";
import { storage } from "../storage";
import { sha256 } from "../security";

const run = promisify(execFile);

export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 60 * 1024 * 1024;

/** Détection du vrai type par signature binaire (on ne fait jamais confiance à l'extension ni au type annoncé). */
export function sniffMime(buf: Buffer): string | null {
  const h = buf.subarray(0, 16);
  if (h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff) return "image/jpeg";
  if (h.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (h.subarray(0, 6).toString("ascii") === "GIF87a" || h.subarray(0, 6).toString("ascii") === "GIF89a") return "image/gif";
  if (h.subarray(0, 4).toString("ascii") === "RIFF" && h.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (h.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = h.subarray(8, 12).toString("ascii");
    if (/^(avif|avis)/.test(brand)) return "image/avif";
    if (/^(heic|heix|mif1)/.test(brand)) return "image/heic";
    return "video/mp4";
  }
  if (h[0] === 0x1a && h[1] === 0x45 && h[2] === 0xdf && h[3] === 0xa3) return "video/webm";
  return null;
}

export function kindFromMime(mime: string): "image" | "gif" | "video" | null {
  if (mime === "image/gif") return "gif";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  return null;
}

/** dHash 64 bits : empreinte perceptuelle robuste au redimensionnement et à la compression. */
export async function dhash(input: Buffer): Promise<bigint> {
  const { data } = await sharp(input, { animated: false }).greyscale().resize(9, 8, { fit: "fill" }).raw().toBuffer({ resolveWithObject: true });
  let hash = 0n;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const left = data[y * 9 + x];
      const right = data[y * 9 + x + 1];
      hash = (hash << 1n) | (left > right ? 1n : 0n);
    }
  }
  // stocké en bigint signé PostgreSQL
  return BigInt.asIntN(64, hash);
}

export function hamming(a: bigint, b: bigint): number {
  let x = BigInt.asUintN(64, a ^ b);
  let n = 0;
  while (x) {
    n += Number(x & 1n);
    x >>= 1n;
  }
  return n;
}

async function dominantColor(input: Buffer): Promise<string> {
  const { dominant } = await sharp(input, { animated: false }).stats();
  return `#${[dominant.r, dominant.g, dominant.b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

async function ocr(input: Buffer): Promise<string | null> {
  const dir = await mkdtemp(join(tmpdir(), "tlr-ocr-"));
  try {
    const png = join(dir, "in.png");
    await sharp(input, { animated: false }).greyscale().resize({ width: 1400, withoutEnlargement: true }).png().toFile(png);
    const { stdout } = await run("tesseract", [png, "stdout", "-l", "fra+eng", "--psm", "11"], { timeout: 20_000 });
    const text = stdout.replace(/\s+/g, " ").trim();
    return text.length >= 3 ? text.slice(0, 2000) : null;
  } catch {
    return null; // tesseract absent (hébergement serverless) : l'OCR est simplement ignoré
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export interface IngestResult {
  id: string;
  duplicateOf: string | null;
  nearDuplicates: { id: string; distance: number }[];
}

/**
 * Valide, analyse, optimise et stocke un média.
 * Images : WebP optimisé + miniature 480 px, dHash, couleur dominante, transparence, OCR si disponible.
 * GIF : conservé tel quel (animation), miniature fixe.
 * Vidéos : conservées (MP4/WebM), affiche extraite à 1 s, durée et dimensions via ffprobe, dHash de l'affiche.
 */
export async function ingestMedia(
  buf: Buffer,
  opts: { createdBy: string | null; visibility?: "public" | "private"; runOcr?: boolean },
): Promise<IngestResult> {
  const mime = sniffMime(buf);
  if (!mime) throw new MediaError("Format non reconnu. Formats acceptés : JPEG, PNG, WebP, AVIF, GIF, MP4, WebM.");
  const kind = kindFromMime(mime);
  if (!kind) throw new MediaError("Format non pris en charge.");
  if (kind === "video" ? buf.length > MAX_VIDEO_BYTES : buf.length > MAX_IMAGE_BYTES) {
    throw new MediaError(`Fichier trop lourd (max ${kind === "video" ? 60 : 15} Mo).`);
  }

  const hash = sha256(buf);
  const [same] = await db()<{ id: string }[]>`SELECT id FROM media WHERE sha256 = ${hash} AND status = 'ready' LIMIT 1`;
  if (same) return { id: same.id, duplicateOf: same.id, nearDuplicates: [] };

  const id = crypto.randomUUID();
  const prefix = `m/${id.slice(0, 2)}/${id}`;
  let storageKey = "";
  let thumbKey: string | null = null;
  let posterKey: string | null = null;
  let width: number | null = null;
  let height: number | null = null;
  let duration: number | null = null;
  let still: Buffer;
  let storedMime = mime;
  let hasAlpha = false;

  try {
    if (kind === "video") {
      const dir = await mkdtemp(join(tmpdir(), "tlr-vid-"));
      try {
        const ext = mime === "video/webm" ? "webm" : "mp4";
        const src = join(dir, `in.${ext}`);
        await writeFile(src, buf);
        const { stdout } = await run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", src], { timeout: 20_000 });
        const probe = JSON.parse(stdout) as { streams?: { width: number; height: number }[]; format?: { duration?: string } };
        if (!probe.streams?.length) throw new MediaError("Aucune piste vidéo lisible : fichier corrompu ?");
        width = probe.streams[0].width;
        height = probe.streams[0].height;
        duration = Math.round(Number(probe.format?.duration ?? 0) * 1000);
        const frame = join(dir, "poster.jpg");
        await run("ffmpeg", ["-v", "error", "-ss", duration > 1500 ? "1" : "0", "-i", src, "-frames:v", "1", "-q:v", "3", frame], { timeout: 30_000 });
        still = await readFile(frame);
        storageKey = `${prefix}/original.${ext}`;
        await storage().put(storageKey, buf, mime);
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
      posterKey = `${prefix}/poster.webp`;
      await storage().put(posterKey, await sharp(still).resize({ width: 1280, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer(), "image/webp");
    } else {
      const meta = await sharp(buf, { animated: kind === "gif" }).metadata().catch(() => null);
      if (!meta?.width) throw new MediaError("Image illisible ou corrompue.");
      width = meta.width;
      height = kind === "gif" ? (meta.pageHeight ?? meta.height ?? null) : (meta.height ?? null);
      hasAlpha = !!meta.hasAlpha;
      still = await sharp(buf, { animated: false }).rotate().toBuffer();
      if (kind === "gif") {
        storageKey = `${prefix}/original.gif`;
        await storage().put(storageKey, buf, "image/gif");
      } else {
        // ré-encodage : supprime les métadonnées EXIF (vie privée) et optimise
        const out = await sharp(buf).rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 84, alphaQuality: 90 }).toBuffer();
        storageKey = `${prefix}/original.webp`;
        storedMime = "image/webp";
        await storage().put(storageKey, out, storedMime);
      }
    }

    thumbKey = `${prefix}/thumb.webp`;
    await storage().put(thumbKey, await sharp(still).resize({ width: 480, withoutEnlargement: true }).webp({ quality: 74 }).toBuffer(), "image/webp");

    const dh = await dhash(still);
    const color = await dominantColor(still);
    const text = opts.runOcr === false || kind === "video" ? null : await ocr(still);

    await db()`INSERT INTO media (id, kind, storage_key, thumb_key, poster_key, mime, bytes, width, height, duration_ms, sha256, dhash,
        dominant_color, has_alpha, ocr_text, visibility, status, created_by)
      VALUES (${id}, ${kind}, ${storageKey}, ${thumbKey}, ${posterKey}, ${storedMime}, ${buf.length}, ${width}, ${height}, ${duration},
        ${hash}, ${dh.toString()}, ${color}, ${hasAlpha}, ${text}, ${opts.visibility ?? "private"}, 'ready', ${opts.createdBy})`;

    const near = await db()<{ id: string; distance: number }[]>`
      SELECT id, bit_count((dhash # ${dh.toString()}::bigint)::bit(64))::int AS distance FROM media
      WHERE id <> ${id} AND dhash IS NOT NULL AND bit_count((dhash # ${dh.toString()}::bigint)::bit(64)) <= 8
      ORDER BY distance LIMIT 5`;
    return { id, duplicateOf: null, nearDuplicates: near };
  } catch (e) {
    for (const k of [storageKey, thumbKey, posterKey]) if (k) await storage().remove(k);
    if (e instanceof MediaError) throw e;
    if ((e as NodeJS.ErrnoException)?.code === "ENOENT" && kind === "video") {
      throw new MediaError("Les vidéos ne peuvent pas être traitées sur cet hébergement (ffmpeg absent). Ajoute plutôt un lecteur intégré YouTube, ou une image.");
    }
    console.error("[media] échec du traitement", e);
    throw new MediaError("Le fichier n'a pas pu être traité. Vérifie qu'il n'est pas corrompu.");
  }
}

export class MediaError extends Error {}

export async function deleteMedia(id: string) {
  const [m] = await db()<{ storage_key: string; thumb_key: string | null; poster_key: string | null }[]>`
    DELETE FROM media WHERE id = ${id} RETURNING storage_key, thumb_key, poster_key`;
  if (!m) return;
  for (const k of [m.storage_key, m.thumb_key, m.poster_key]) if (k) await storage().remove(k);
}

/** Version PNG avec transparence pour les stickers (format le plus compatible avec les messageries). */
export async function stickerPng(buf: Buffer): Promise<Buffer> {
  return sharp(buf, { animated: false }).resize(512, 512, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
}
