import { NextResponse, type NextRequest } from "next/server";
import { GATE_COOKIE, gateToken, sameString } from "@/lib/gate";
import { rateLimit, visitorHash } from "@/server/security";

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const typed = String(form.get("code") ?? "").slice(0, 100);
  const raw = String(form.get("suite") ?? "/");
  const suite = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
  const back = (err: string) => NextResponse.redirect(new URL(`/acces?erreur=${err}&suite=${encodeURIComponent(suite)}`, req.url), 303);

  const code = process.env.SITE_ACCESS_CODE;
  const secret = process.env.APP_SECRET;
  if (!code || code === "off" || !secret) return NextResponse.redirect(new URL(suite, req.url), 303);
  const who = visitorHash(req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null, req.headers.get("user-agent"));
  if (!(await rateLimit(`acces:${who}`, 8, 15 * 60))) return back("trop");

  const [a, b] = await Promise.all([gateToken(typed, secret), gateToken(code, secret)]);
  if (!sameString(a, b)) return back("code");
  const res = NextResponse.redirect(new URL(suite, req.url), 303);
  res.cookies.set(GATE_COOKIE, b, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  return res;
}
