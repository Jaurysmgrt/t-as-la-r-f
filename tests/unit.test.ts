import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { base32Decode, base32Encode, totpCode, verifyTotp } from "../src/server/security";
import { scoreSignal } from "../src/server/trends";
import { dhash, hamming, kindFromMime, sniffMime } from "../src/server/media/process";
import { can } from "../src/server/permissions";

describe("TOTP (RFC 6238)", () => {
  it("donne le vecteur de test officiel", () => {
    // Secret ASCII « 12345678901234567890 », T = 59 s → 287082 (6 chiffres)
    const secret = base32Encode(Buffer.from("12345678901234567890"));
    expect(totpCode(secret, 59_000)).toBe("287082");
    expect(base32Decode(secret).toString()).toBe("12345678901234567890");
  });
  it("accepte un décalage d'une période et refuse le reste", () => {
    const secret = base32Encode(Buffer.from("abcdefghijabcdefghij"));
    const now = 1_700_000_000_000;
    expect(verifyTotp(secret, totpCode(secret, now - 30_000), now)).toBe(true);
    expect(verifyTotp(secret, totpCode(secret, now - 120_000), now)).toBe(false);
    expect(verifyTotp(secret, "abc", now)).toBe(false);
  });
});

describe("tendances", () => {
  it("n'appelle pas tendance un volume stable", () => {
    const r = scoreSignal({ window: 100, baseline: 100, diversity: 50, sources: 2 });
    expect(r.score).toBe(0);
  });
  it("détecte une accélération et qualifie la confiance", () => {
    const r = scoreSignal({ window: 60, baseline: 5, diversity: 20, sources: 2 });
    expect(r.velocity).toBeGreaterThan(5);
    expect(r.confidence).toBe("high");
  });
  it("signale des données insuffisantes", () => {
    expect(scoreSignal({ window: 3, baseline: 0, diversity: 1, sources: 1 }).confidence).toBe("insufficient");
  });
});

describe("médias", () => {
  it("reconnaît les formats par leur signature", async () => {
    const png = await sharp({ create: { width: 4, height: 4, channels: 3, background: "#fff" } }).png().toBuffer();
    expect(sniffMime(png)).toBe("image/png");
    expect(sniffMime(Buffer.from("GIF89a......"))).toBe("image/gif");
    expect(sniffMime(Buffer.from("<html>hello</html>"))).toBeNull();
    expect(kindFromMime("image/gif")).toBe("gif");
  });
  it("donne une empreinte proche pour une image redimensionnée", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#123"/><circle cx="90" cy="100" r="60" fill="#fe0"/></svg>');
    const a = await dhash(await sharp(svg).png().toBuffer());
    const b = await dhash(await sharp(svg).resize(120).jpeg({ quality: 50 }).toBuffer());
    const other = await dhash(await sharp(Buffer.from(svg.toString().replace('cx="90"', 'cx="230"'))).png().toBuffer());
    expect(hamming(a, b)).toBeLessThanOrEqual(6);
    expect(hamming(a, other)).toBeGreaterThan(10);
  });
});

describe("permissions", () => {
  it("cloisonne le studio par rôle", () => {
    expect(can("user", "studio.access")).toBe(false);
    expect(can("moderator", "moderation.review")).toBe(true);
    expect(can("moderator", "catalog.edit")).toBe(false);
    expect(can("editor", "ads.manage")).toBe(false);
    expect(can("admin", "ads.manage")).toBe(true);
  });
});
