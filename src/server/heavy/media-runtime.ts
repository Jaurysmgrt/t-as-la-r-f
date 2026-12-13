/* Charge ffmpeg et l'OCR (tesseract.js, français + anglais) pour la route qui importe ce fichier. */
import { createRequire } from "node:module";
import ffmpegPath from "ffmpeg-static";
import * as tesseract from "tesseract.js";
import { heavy, type TesseractModule } from "./registry";

const req = createRequire(import.meta.url);

heavy.ffmpegPath = (ffmpegPath as unknown as string | null) ?? undefined;
heavy.tesseract = tesseract as unknown as TesseractModule;
heavy.tessData = {
  fra: (req("@tesseract.js-data/fra") as { langPath: string }).langPath,
  eng: (req("@tesseract.js-data/eng") as { langPath: string }).langPath,
};
