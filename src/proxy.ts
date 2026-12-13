import { NextResponse, type NextRequest } from "next/server";
import { GATE_COOKIE, gateToken, sameString } from "@/lib/gate";

/**
 * Site privé : tant que SITE_ACCESS_CODE est défini, il faut avoir saisi le code une fois
 * (cookie d'un an) ou l'envoyer dans l'en-tête x-tlr-acces (application mobile).
 */
const OPEN = ["/acces", "/api/acces", "/api/health", "/api/cron/tick", "/manifest.webmanifest", "/icon.svg", "/apple-icon.png", "/robots.txt"];

export async function proxy(req: NextRequest) {
  const code = process.env.SITE_ACCESS_CODE;
  const secret = process.env.APP_SECRET;
  if (!code || code === "off" || !secret) return NextResponse.next(); // "off" : site ouvert à tous
  const path = req.nextUrl.pathname;
  if (OPEN.some((p) => path === p || path.startsWith(p + "/"))) return NextResponse.next();

  const expected = await gateToken(code, secret);
  const cookie = req.cookies.get(GATE_COOKIE)?.value ?? "";
  const header = req.headers.get("x-tlr-acces");
  if (sameString(cookie, expected) || (header && sameString(await gateToken(header, secret), expected))) return NextResponse.next();

  if (path.startsWith("/api/")) {
    if (req.method === "OPTIONS") return NextResponse.next();
    return NextResponse.json({ error: "Site privé : code d'accès requis." }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/acces";
  url.search = path === "/" ? "" : `?suite=${encodeURIComponent(path + req.nextUrl.search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon).*)"],
};
