import { mkdir, readFile, unlink, writeFile, stat } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { AwsClient } from "aws4fetch";
import { del as blobDel, get as blobGet, put as blobPut } from "@vercel/blob";
import { env } from "./env";

/**
 * Stockage objet des médias, séparé des métadonnées.
 * - local : dossier sur disque (développement, serveur unique)
 * - s3 : tout service compatible S3 (Cloudflare R2, Supabase Storage, Backblaze…)
 * Les fichiers ne sont jamais servis directement : ils passent par /api/media, qui vérifie la visibilité.
 */
export interface Storage {
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<Buffer | null>;
  remove(key: string): Promise<void>;
}

function assertSafeKey(key: string) {
  if (!/^[a-z0-9][a-z0-9/_.-]{0,200}$/.test(key) || key.includes("..")) throw new Error("Clé de stockage invalide");
}

class LocalStorage implements Storage {
  private root = resolve(env().STORAGE_DIR);
  private path(key: string) {
    assertSafeKey(key);
    const p = resolve(join(this.root, key));
    if (!p.startsWith(this.root + sep)) throw new Error("Chemin hors du stockage");
    return p;
  }
  async put(key: string, body: Buffer) {
    const p = this.path(key);
    await mkdir(dirname(p), { recursive: true });
    await writeFile(p, body);
  }
  async get(key: string) {
    try {
      const p = this.path(key);
      await stat(p);
      return await readFile(p);
    } catch {
      return null;
    }
  }
  async remove(key: string) {
    try {
      await unlink(this.path(key));
    } catch {
      /* déjà absent */
    }
  }
}

class S3Storage implements Storage {
  private client: AwsClient;
  private base: string;
  constructor() {
    const { S3_ENDPOINT, S3_BUCKET, S3_REGION, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = process.env;
    if (!S3_ENDPOINT || !S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY) {
      throw new Error("Stockage S3 incomplet : S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID et S3_SECRET_ACCESS_KEY sont requis.");
    }
    this.client = new AwsClient({ accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY, region: S3_REGION ?? "auto", service: "s3" });
    this.base = `${S3_ENDPOINT.replace(/\/$/, "")}/${S3_BUCKET}`;
  }
  async put(key: string, body: Buffer, contentType: string) {
    assertSafeKey(key);
    const res = await this.client.fetch(`${this.base}/${key}`, { method: "PUT", body: new Uint8Array(body), headers: { "Content-Type": contentType } });
    if (!res.ok) throw new Error(`S3 PUT ${res.status}`);
  }
  async get(key: string) {
    assertSafeKey(key);
    const res = await this.client.fetch(`${this.base}/${key}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`S3 GET ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  }
  async remove(key: string) {
    assertSafeKey(key);
    await this.client.fetch(`${this.base}/${key}`, { method: "DELETE" });
  }
}

/** Vercel Blob en mode privé (offre gratuite Hobby) : jeton BLOB_READ_WRITE_TOKEN injecté par Vercel. */
class VercelBlobStorage implements Storage {
  async put(key: string, body: Buffer, contentType: string) {
    assertSafeKey(key);
    await blobPut(key, body, { access: "private", contentType, addRandomSuffix: false, allowOverwrite: true });
  }
  async get(key: string) {
    assertSafeKey(key);
    const r = await blobGet(key, { access: "private" });
    if (!r || r.statusCode !== 200) return null;
    return Buffer.from(await new Response(r.stream).arrayBuffer());
  }
  async remove(key: string) {
    assertSafeKey(key);
    await blobDel(key).catch(() => {});
  }
}

let instance: Storage | null = null;
export function storage(): Storage {
  if (!instance) {
    const d = env().STORAGE_DRIVER;
    instance = d === "s3" ? new S3Storage() : d === "vercel-blob" ? new VercelBlobStorage() : new LocalStorage();
  }
  return instance;
}

export { mediaUrl } from "@/lib/format";
