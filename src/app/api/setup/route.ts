import { NextResponse, type NextRequest } from "next/server";
import { safeEqual } from "@/server/security";
import { runSeed } from "@/server/seed";

/**
 * Initialisation du catalogue sur une base vide, depuis l'hébergement (utile quand la base
 * n'est joignable que depuis le serveur). Désactivée tant que SETUP_SECRET n'est pas défini ;
 * à retirer de l'environnement après usage.
 */
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const secret = process.env.SETUP_SECRET;
  if (!secret || secret.length < 24) return NextResponse.json({ error: "Désactivé" }, { status: 404 });
  if (!safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  const r = await runSeed();
  return NextResponse.json({ ok: true, ...r });
}
