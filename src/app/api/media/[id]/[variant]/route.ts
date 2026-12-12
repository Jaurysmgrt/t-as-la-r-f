import { NextResponse, type NextRequest } from "next/server";
import sharp from "sharp";
import { currentUser } from "@/server/auth";
import { db } from "@/server/db";
import { stickerPng } from "@/server/media/process";
import { can } from "@/server/permissions";
import { storage } from "@/server/storage";

type Params = Promise<{ id: string; variant: string }>;

/**
 * Sert un média en vérifiant sa visibilité : public, ou privé pour son auteur et l'équipe.
 * Le média d'une référence publiée dont les droits ont été retirés n'est plus servi.
 */
export async function GET(req: NextRequest, { params }: { params: Params }) {
  const { id, variant } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id) || !["original", "thumb", "poster", "png", "sticker"].includes(variant)) {
    return new NextResponse("Introuvable", { status: 404 });
  }
  const [m] = await db()<{ storage_key: string; thumb_key: string | null; poster_key: string | null; mime: string; visibility: string; created_by: string | null; kind: string; takedown: boolean; status: string }[]>`
    SELECT m.storage_key, m.thumb_key, m.poster_key, m.mime, m.visibility, m.created_by, m.kind, m.status,
      EXISTS (SELECT 1 FROM refs r WHERE r.primary_media_id = m.id AND r.rights_status = 'takedown') AS takedown
    FROM media m WHERE m.id = ${id}`;
  if (!m || m.status !== "ready") return new NextResponse("Introuvable", { status: 404 });

  let isPublic = m.visibility === "public" && !m.takedown;
  if (!isPublic) {
    const u = await currentUser();
    isPublic = !!u && (u.id === m.created_by || can(u.role, "moderation.review"));
    if (!isPublic) return new NextResponse("Accès refusé", { status: 403 });
  }

  const key = variant === "thumb" ? (m.thumb_key ?? m.storage_key) : variant === "poster" ? (m.poster_key ?? m.thumb_key ?? m.storage_key) : m.storage_key;
  const buf = await storage().get(key);
  if (!buf) return new NextResponse("Fichier manquant", { status: 404 });

  let body: Buffer = buf;
  let type = variant === "thumb" || variant === "poster" ? "image/webp" : m.mime;
  if (variant === "png" || variant === "sticker") {
    if (m.kind === "video") return new NextResponse("Format indisponible pour une vidéo", { status: 400 });
    body = variant === "sticker" ? await stickerPng(buf) : await sharp(buf, { animated: false }).png().toBuffer();
    type = "image/png";
  }

  const headers: Record<string, string> = {
    "Content-Type": type,
    "Cache-Control": m.visibility === "public" ? "public, max-age=86400, stale-while-revalidate=604800" : "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'",
  };
  if (req.nextUrl.searchParams.get("download")) {
    const ext = type.split("/")[1]?.replace("jpeg", "jpg") ?? "bin";
    headers["Content-Disposition"] = `attachment; filename="tas-la-ref-${id.slice(0, 8)}${variant === "sticker" ? "-sticker" : ""}.${ext}"`;
  }
  return new NextResponse(new Uint8Array(body), { headers });
}
