import type { Metadata, Viewport } from "next";
import "@fontsource-variable/unbounded/index.css";
import "@fontsource-variable/instrument-sans/index.css";
import "@fontsource/anton/400.css";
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
