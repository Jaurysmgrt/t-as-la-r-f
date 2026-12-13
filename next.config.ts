import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/** En-têtes de sécurité appliqués à toutes les réponses. */
const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://media.giphy.com https://*.giphy.com https://media.tenor.com https://upload.wikimedia.org https://i.ytimg.com",
      "media-src 'self' blob: https://*.giphy.com https://media.tenor.com",
      "font-src 'self' data:",
      "connect-src 'self'",
      "frame-src https://www.youtube-nocookie.com https://giphy.com",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "base-uri 'self'",
      "object-src 'none'",
    ].join("; "),
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(self), payment=()" },
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
];

const nextConfig: NextConfig = {
  // Modèle de cache classique : pages dynamiques par défaut (données vivantes, sessions).
  cacheComponents: false,
  partialPrefetching: false,
  poweredByHeader: false,
  serverExternalPackages: ["sharp", "@node-rs/argon2", "postgres", "@huggingface/transformers", "onnxruntime-node", "tesseract.js", "ffmpeg-static", "@ffprobe-installer/ffprobe"],
  experimental: {
    serverActions: { bodySizeLimit: "64mb" },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/studio/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }] },
    ];
  },
};

export default nextConfig;
