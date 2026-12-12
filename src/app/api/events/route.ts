import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { currentUser } from "@/server/auth";
import { db } from "@/server/db";
import { rateLimit, visitorHash } from "@/server/security";

const schema = z.object({
  kind: z.enum(["share", "copy_image", "copy_link", "download", "sticker", "click_result"]),
  refId: z.string().uuid().optional(),
  meta: z.record(z.string(), z.unknown()).optional(),
});

/** Mesure d'usage sans cookie ni identifiant persistant. */
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const visitor = visitorHash(ip, req.headers.get("user-agent"));
  if (!(await rateLimit(`ev:${visitor}`, 120, 60))) return NextResponse.json({ ok: false }, { status: 429 });
  const u = await currentUser();
  const meta = JSON.parse(JSON.stringify(parsed.data.meta ?? {}).slice(0, 500) || "{}");
  await db()`INSERT INTO events (kind, ref_id, user_id, visitor_hash, meta) VALUES (${parsed.data.kind}, ${parsed.data.refId ?? null}, ${u?.id ?? null}, ${visitor}, ${db().json(meta)})`;
  if (parsed.data.refId && ["share", "copy_image", "download", "sticker"].includes(parsed.data.kind)) {
    await db()`UPDATE refs SET shares = shares + 1 WHERE id = ${parsed.data.refId}`;
  }
  return NextResponse.json({ ok: true });
}
