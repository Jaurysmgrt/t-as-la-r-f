import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "T'as la ref ?",
    short_name: "T'as la ref",
    description: "Retrouve n'importe quel meme à partir d'un souvenir flou.",
    start_url: "/",
    display: "standalone",
    background_color: "#eef0f7",
    theme_color: "#2e3fd9",
    lang: "fr",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    share_target: {
      action: "/recherche/image",
      method: "GET",
      params: { text: "q", url: "url" },
    },
  } as MetadataRoute.Manifest;
}
