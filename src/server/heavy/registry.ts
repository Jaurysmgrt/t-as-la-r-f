import type * as Transformers from "@huggingface/transformers";

/**
 * Les dépendances lourdes (IA, ffmpeg, OCR) ne sont chargées que par les routes qui en ont besoin :
 * chaque route concernée importe `ai-runtime` ou `media-runtime`, qui les inscrivent ici.
 * Les autres routes restent légères (moins de fonctions et de mémoire sur un hébergement serverless).
 */
export interface TesseractModule {
  createWorker(langs: string[], oem: number, options: Record<string, unknown>): Promise<unknown>;
}

interface Heavy {
  transformers?: typeof Transformers;
  ffmpegPath?: string;
  tesseract?: TesseractModule;
  tessData?: { fra: string; eng: string };
}

const g = globalThis as unknown as { __tlrHeavy?: Heavy };
export const heavy: Heavy = (g.__tlrHeavy ??= {});

export class HeavyUnavailable extends Error {
  constructor(what: string) {
    super(`${what} n'est pas chargé sur cette route`);
    this.name = "HeavyUnavailable";
  }
}
