#!/usr/bin/env node
/**
 * Installe les modèles d'IA locale (gratuits, hors ligne) dans .models/ :
 *  - Xenova/multilingual-e5-small (q8, 384 dimensions) pour la recherche sémantique
 *  - Xenova/whisper-small (q8) pour la transcription des vidéos
 *
 * Source 1 : Hugging Face (dépôts officiels Xenova). Source 2, si Hugging Face est injoignable :
 * des paquets npm qui republient ces mêmes fichiers. Les poids ONNX sont vérifiés par SHA-256
 * dans les deux cas, donc un fichier altéré est refusé.
 *
 * Usage : npm run ai:setup   (ajouter --force pour tout retélécharger)
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const ROOT = process.env.LOCAL_MODEL_DIR ?? join(process.cwd(), ".models");
const FORCE = process.argv.includes("--force");

const MODELS = [
  {
    id: "Xenova/multilingual-e5-small",
    files: ["config.json", "tokenizer.json", "tokenizer_config.json", "special_tokens_map.json", "onnx/model_quantized.onnx"],
    sha: { "onnx/model_quantized.onnx": "f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193" },
    npm: { pkg: "dsh-plugin-discover-model@0.1.0", map: (f) => f.replace(/^onnx\//, "") },
  },
  {
    id: "Xenova/whisper-small",
    files: [
      "added_tokens.json", "config.json", "generation_config.json", "merges.txt", "normalizer.json", "preprocessor_config.json",
      "special_tokens_map.json", "tokenizer.json", "tokenizer_config.json", "vocab.json",
      "onnx/encoder_model_quantized.onnx", "onnx/decoder_model_merged_quantized.onnx",
    ],
    sha: {
      "onnx/encoder_model_quantized.onnx": "969f5ac12974340386bf7a02ea6626003e5e2dee396ffc6ab0eec282bf55ba06",
      "onnx/decoder_model_merged_quantized.onnx": "fcfc6100dc7339e7507e10f8b274350be7c4f8d8b575f0293f94cc0e156d6d24",
    },
    npm: { pkg: "sts-whisper-small@1.0.0", map: (f) => `models/Xenova/whisper-small/${f}` },
  },
];

const sha256 = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const ok = (m, f) => {
  const p = join(ROOT, m.id, f);
  if (!existsSync(p) || statSync(p).size === 0) return false;
  return !m.sha[f] || sha256(p) === m.sha[f];
};

async function fromHub(m) {
  for (const f of m.files) {
    if (!FORCE && ok(m, f)) continue;
    const url = `https://huggingface.co/${m.id}/resolve/main/${f}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(10 * 60_000) });
    if (!r.ok) throw new Error(`${url} → HTTP ${r.status}`);
    const out = join(ROOT, m.id, f);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, Buffer.from(await r.arrayBuffer()));
    if (!ok(m, f)) throw new Error(`empreinte invalide pour ${m.id}/${f}`);
    console.log(`  ✓ ${f}`);
  }
}

function fromNpm(m) {
  const dir = mkdtempSync(join(tmpdir(), "tlr-model-"));
  try {
    execFileSync("npm", ["pack", m.npm.pkg, "--silent", "--pack-destination", dir], { stdio: ["ignore", "ignore", "inherit"] });
    const tgz = readdirSync(dir).find((f) => f.endsWith(".tgz"));
    execFileSync("tar", ["-xzf", join(dir, tgz), "-C", dir]);
    for (const f of m.files) {
      const src = join(dir, "package", m.npm.map(f));
      if (!existsSync(src)) {
        console.warn(`  ! ${f} absent du paquet ${m.npm.pkg}`);
        continue;
      }
      const out = join(ROOT, m.id, f);
      mkdirSync(dirname(out), { recursive: true });
      cpSync(src, out);
      if (!ok(m, f)) throw new Error(`empreinte invalide pour ${m.id}/${f} (paquet ${m.npm.pkg})`);
      console.log(`  ✓ ${f}`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

for (const m of MODELS) {
  if (!FORCE && m.files.every((f) => ok(m, f))) {
    console.log(`${m.id} : déjà installé et vérifié`);
    continue;
  }
  console.log(`${m.id} : installation…`);
  try {
    await fromHub(m);
  } catch (e) {
    console.log(`  Hugging Face indisponible (${e.message}), repli sur npm ${m.npm.pkg}`);
    fromNpm(m);
  }
  const missing = m.files.filter((f) => !ok(m, f));
  if (missing.length) {
    console.error(`${m.id} : fichiers manquants ou invalides : ${missing.join(", ")}`);
    process.exitCode = 1;
  }
}
console.log(`Modèles dans ${ROOT}`);
