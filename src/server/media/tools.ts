import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import { heavy, HeavyUnavailable } from "../heavy/registry";

/**
 * Outils médias portables : on privilégie les binaires du système quand ils existent,
 * sinon ceux fournis par npm (ffmpeg-static, tesseract.js). Ainsi
 * vidéos, OCR et transcription fonctionnent aussi sur un hébergement serverless.
 */
const run = promisify(execFile);

async function hasBinary(name: string): Promise<boolean> {
  if (process.env.FORCE_BUNDLED_TOOLS === "1") return false; // pour tester le mode serverless
  try {
    await run(name, ["-version"], { timeout: 5000 });
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code !== "ENOENT";
  }
}

let ffmpegPath: Promise<string> | null = null;

export function ffmpeg(): Promise<string> {
  ffmpegPath ??= hasBinary("ffmpeg").then((ok) => {
    if (ok) return "ffmpeg";
    if (!heavy.ffmpegPath) {
      ffmpegPath = null; // réessayer si la route charge ffmpeg plus tard
      throw new HeavyUnavailable("ffmpeg");
    }
    return heavy.ffmpegPath;
  });
  return ffmpegPath;
}

export async function runFfmpeg(args: string[], timeout = 60_000) {
  return run(await ffmpeg(), args, { timeout, maxBuffer: 256 * 1024 * 1024, encoding: "buffer" });
}

/**
 * Dimensions et durée d'une vidéo, lues dans la sortie de `ffmpeg -i` : un seul binaire à embarquer
 * (ffprobe doublerait la taille des fonctions serverless).
 */
export async function probeVideo(src: string): Promise<{ width: number; height: number; durationMs: number } | null> {
  let err = "";
  try {
    await run(await ffmpeg(), ["-hide_banner", "-i", src], { timeout: 20_000 });
  } catch (e) {
    err = String((e as { stderr?: string }).stderr ?? "");
  }
  return parseFfmpegInfo(err);
}

export function parseFfmpegInfo(text: string): { width: number; height: number; durationMs: number } | null {
  const v = text.match(/Stream #\S+.*?Video:.*?,\s(\d{2,5})x(\d{2,5})[\s,]/);
  if (!v) return null;
  const d = text.match(/Duration:\s*(\d+):(\d{2}):(\d{2}(?:\.\d+)?)/);
  const durationMs = d ? Math.round((Number(d[1]) * 3600 + Number(d[2]) * 60 + Number(d[3])) * 1000) : 0;
  return { width: Number(v[1]), height: Number(v[2]), durationMs };
}

// ───── OCR ─────
type TessWorker = { recognize(img: Buffer): Promise<{ data: { text: string } }> };
const g = globalThis as unknown as { __tlrTess?: Promise<TessWorker> };

async function tesseractJs(): Promise<TessWorker> {
  g.__tlrTess ??= (async () => {
    if (!heavy.tesseract || !heavy.tessData) throw new HeavyUnavailable("L'OCR");
    const { createWorker } = heavy.tesseract;
    const { copyFile, mkdir } = await import("node:fs/promises");
    // Les données de langue viennent des paquets npm ; on les réunit dans un même dossier
    const langDir = join(tmpdir(), "tlr-tessdata");
    await mkdir(langDir, { recursive: true });
    for (const code of ["fra", "eng"] as const) {
      await copyFile(join(heavy.tessData[code], `${code}.traineddata.gz`), join(langDir, `${code}.traineddata.gz`));
    }
    const worker = await createWorker(["fra", "eng"], 1, {
      langPath: langDir,
      gzip: true,
      cachePath: join(tmpdir(), "tlr-tess-cache"),
      logger: () => {},
    } as never);
    await (worker as unknown as { setParameters(p: Record<string, string>): Promise<unknown> }).setParameters({ tessedit_pageseg_mode: "11" });
    return worker as unknown as TessWorker;
  })();
  g.__tlrTess.catch(() => (g.__tlrTess = undefined));
  return g.__tlrTess;
}

/** Lit le texte d'une image (répliques incrustées, légendes). Renvoie null si rien d'exploitable. */
export async function ocrImage(input: Buffer): Promise<string | null> {
  const png = await sharp(input, { animated: false }).greyscale().resize({ width: 1400, withoutEnlargement: true }).png().toBuffer();
  let text = "";
  if (await hasBinary("tesseract")) {
    const dir = await mkdtemp(join(tmpdir(), "tlr-ocr-"));
    try {
      await writeFile(join(dir, "in.png"), png);
      const { stdout } = await run("tesseract", [join(dir, "in.png"), "stdout", "-l", "fra+eng", "--psm", "11"], { timeout: 20_000 });
      text = stdout;
    } catch {
      text = "";
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  } else {
    try {
      text = (await (await tesseractJs()).recognize(png)).data.text;
    } catch (e) {
      console.error("[ocr] tesseract.js", e);
      return null;
    }
  }
  const clean = text.replace(/[^\p{L}\p{N}'’ ]+/gu, " ").replace(/\s+/g, " ").trim();
  return clean.split(" ").filter((w) => w.length > 2).length >= 2 ? clean.slice(0, 2000) : null;
}

// ───── Transcription (Whisper small multilingue, local et gratuite) ─────
type Asr = (audio: Float32Array, opts: Record<string, unknown>) => Promise<{ text: string; chunks?: { timestamp: [number, number | null]; text: string }[] }>;
const ga = globalThis as unknown as { __tlrAsr?: Promise<Asr> };

async function asrPipeline(): Promise<Asr> {
  ga.__tlrAsr ??= (async () => {
    if (!heavy.transformers) throw new HeavyUnavailable("L'IA locale");
    const { pipeline, env: hf } = heavy.transformers;
    hf.localModelPath = process.env.LOCAL_MODEL_DIR ?? join(process.cwd(), ".models") + "/";
    hf.allowRemoteModels = process.env.ALLOW_MODEL_DOWNLOAD !== "false";
    if (process.env.VERCEL) hf.cacheDir = "/tmp/hf-cache";
    return (await pipeline("automatic-speech-recognition", "Xenova/whisper-small", {
      dtype: { encoder_model: "q8", decoder_model_merged: "q8" },
    } as never)) as unknown as Asr;
  })();
  ga.__tlrAsr.catch(() => (ga.__tlrAsr = undefined));
  return ga.__tlrAsr;
}

export interface Segment {
  startMs: number | null;
  endMs: number | null;
  text: string;
}

/** Transcrit la piste audio d'une vidéo (5 minutes maximum : les memes sont courts). */
const WHISPER_LANG: Record<string, string> = { fr: "french", en: "english", pt: "portuguese", ja: "japanese", es: "spanish", de: "german", it: "italian" };

export async function transcribeVideo(video: Buffer, ext = "mp4", lang?: string): Promise<Segment[]> {
  const dir = await mkdtemp(join(tmpdir(), "tlr-asr-"));
  try {
    const src = join(dir, `in.${ext}`);
    await writeFile(src, video);
    const { stdout } = await runFfmpeg(["-v", "error", "-i", src, "-t", "300", "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "pipe:1"], 120_000);
    const pcm = stdout as unknown as Buffer;
    if (pcm.byteLength < 16000 * 4 * 0.3) return []; // moins de 0,3 s d'audio
    const audio = new Float32Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.byteLength));
    const asr = await asrPipeline();
    const language = lang ? WHISPER_LANG[lang] : undefined; // langue de la fiche ; sinon détection automatique
    const out = await asr(audio, { task: "transcribe", ...(language ? { language } : {}), return_timestamps: true, chunk_length_s: 30, stride_length_s: 5 });
    const chunks = out.chunks?.length ? out.chunks : [{ timestamp: [0, null] as [number, number | null], text: out.text }];
    return chunks
      .map((c) => ({ startMs: Math.round((c.timestamp[0] ?? 0) * 1000), endMs: c.timestamp[1] == null ? null : Math.round(c.timestamp[1] * 1000), text: c.text.trim() }))
      .filter((s) => s.text.length > 1 && !/^\[.*\]$|^\(.*\)$/.test(s.text));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
