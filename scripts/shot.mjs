// Captures d'écran de contrôle : node scripts/shot.mjs /chemin [largeur] [sortie]
import { chromium } from "@playwright/test";
const [, , path = "/", width = "1366", out = "/tmp/shot.png", scheme = "light"] = process.argv;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: Number(width), height: Number(width) < 600 ? 844 : 900 }, colorScheme: scheme });
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(`http://localhost:3000${path}`, { waitUntil: "networkidle" });
await page.screenshot({ path: out, fullPage: process.env.FULL === "1" });
if (errors.length) console.log("Erreurs console:", errors.slice(0, 5).join("\n"));
await browser.close();
