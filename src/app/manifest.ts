import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Trouve ta ref",
    short_name: "Trouve ta ref",
    description: "Retrouve n'importe quel meme à partir d'un souvenir flou.",
    start_url: "/",
    display: "standalone",
    background_color: "#0c0e22",
    theme_color: "#0c0e22",
    lang: "fr",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    share_target: {
      action: "/recherche/image",
      method: "GET",
      params: { text: "q", url: "url" },
    },
  } as MetadataRoute.Manifest;
}
