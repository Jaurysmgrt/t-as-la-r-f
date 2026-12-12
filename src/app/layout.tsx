import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import "@fontsource-variable/bricolage-grotesque/index.css";
import "./globals.css";
import { Toaster } from "@/components/client/Toaster";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: { default: "T'as la ref ? — retrouve n'importe quel meme", template: "%s · T'as la ref ?" },
  description:
    "Le moteur de recherche des memes et des références d'Internet. Décris ce dont tu te souviens, même vaguement : une réplique, une scène, une tête.",
  applicationName: "T'as la ref ?",
  manifest: "/manifest.webmanifest",
  openGraph: { siteName: "T'as la ref ?", locale: "fr_FR", type: "website" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef0f7" },
    { media: "(prefers-color-scheme: dark)", color: "#10132a" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={GeistSans.variable}>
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
