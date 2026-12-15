import type { Metadata, Viewport } from "next";
import "@fontsource-variable/unbounded/index.css";
import "@fontsource-variable/instrument-sans/index.css";
import "@fontsource/anton/400.css";
import "./globals.css";
import { Toaster } from "@/components/client/Toaster";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: { default: "Trouve ta ref — n'importe quel meme en quelques mots", template: "%s · Trouve ta ref" },
  description:
    "Le moteur de recherche des memes et des références d'Internet. Décris ce dont tu te souviens, même vaguement : une réplique, une scène, une tête.",
  applicationName: "Trouve ta ref",
  manifest: "/manifest.webmanifest",
  openGraph: { siteName: "Trouve ta ref", locale: "fr_FR", type: "website", images: [{ url: "/api/og/site", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0c0e22",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <a href="#contenu" className="skip-link">
          Aller au contenu
        </a>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
