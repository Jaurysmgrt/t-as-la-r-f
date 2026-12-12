import { NextResponse } from "next/server";
import { currentUser } from "@/server/auth";
import { audit } from "@/server/audit";
import { db } from "@/server/db";

/** Export de toutes les données personnelles du compte au format JSON (RGPD, art. 20). */
export async function GET() {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  const sql = db();
  const [profile] = await sql`SELECT email, username, display_name, bio, role, created_at, email_verified_at, preferences FROM users WHERE id = ${u.id}`;
  const data = {
    exported_at: new Date().toISOString(),
    profile,
    favorites: await sql`SELECT r.slug, r.title, f.created_at FROM favorites f JOIN refs r ON r.id = f.ref_id WHERE f.user_id = ${u.id}`,
    collections: await sql`SELECT c.title, c.description, c.visibility, c.created_at,
        coalesce(json_agg(json_build_object('slug', r.slug, 'title', r.title) ORDER BY i.position) FILTER (WHERE r.id IS NOT NULL), '[]') AS items
      FROM collections c LEFT JOIN collection_items i ON i.collection_id = c.id LEFT JOIN refs r ON r.id = i.ref_id
      WHERE c.owner_id = ${u.id} GROUP BY c.id`,
    search_history: await sql`SELECT query, created_at FROM search_history WHERE user_id = ${u.id} ORDER BY created_at DESC`,
    contributions: await sql`SELECT kind, status, payload, created_at, review_note FROM contributions WHERE user_id = ${u.id}`,
    reports: await sql`SELECT target_type, reason, details, status, created_at FROM reports WHERE reporter_id = ${u.id}`,
    sessions: await sql`SELECT created_at, last_seen_at, user_agent FROM sessions WHERE user_id = ${u.id}`,
  };
  await audit(u.id, "account.export");
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="tas-la-ref-mes-donnees.json"`, "Cache-Control": "no-store" },
  });
}
