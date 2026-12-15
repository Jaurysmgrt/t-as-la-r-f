import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/** Régie Google AdSense : ses domaines ne sont autorisés que si elle est configurée. */
const adsense = !!process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
const AD_SCRIPT = adsense ? " https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.google.com https://*.gstatic.com https://*.doubleclick.net https://*.adtrafficquality.google" : "";
const AD_FRAME = adsense ? " https://*.googlesyndication.com https://*.doubleclick.net https://www.google.com https://*.adtrafficquality.google" : "";
const AD_CONNECT = adsense ? " https://*.googlesyndication.com https://*.google.com https://*.doubleclick.net https://*.adtrafficquality.google" : "";
const AD_IMG = adsense ? " https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.gstatic.com" : "";

/** En-têtes de sécurité appliqués à toutes les réponses. */
const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${AD_SCRIPT}`,
      "style-src 'self' 'unsafe-inline'",
      `img-src 'self' data: blob: https://media.giphy.com https://*.giphy.com https://media.tenor.com https://upload.wikimedia.org https://*.wikimedia.org https://i.ytimg.com https://*.tiktokcdn.com https://*.tiktokcdn-us.com https://*.cdninstagram.com https://*.fbcdn.net https://i.vimeocdn.com https://*.dmcdn.net https://c.tenor.com${AD_IMG}`,
      "media-src 'self' blob: https://*.giphy.com https://media.tenor.com",
      "font-src 'self' data:",
      `connect-src 'self'${AD_CONNECT}`,
      `frame-src https://www.youtube-nocookie.com https://giphy.com https://tenor.com https://www.tiktok.com https://www.instagram.com https://player.vimeo.com https://geo.dailymotion.com${AD_FRAME}`,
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

const AI_FILES = [
  "./node_modules/onnxruntime-node/package.json",
  "./node_modules/onnxruntime-node/dist/*.js",
  "./node_modules/onnxruntime-common/package.json",
  "./node_modules/onnxruntime-common/dist/cjs/**",
  "./node_modules/onnxruntime-common/dist/esm/**",
  "./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/onnxruntime_binding.node",
  "./node_modules/onnxruntime-node/bin/napi-v6/linux/x64/libonnxruntime.so.1",
];
const MEDIA_FILES = [
  "./node_modules/tesseract.js-core/index.js",
  "./node_modules/tesseract.js-core/package.json",
  "./node_modules/tesseract.js-core/*",
  "./node_modules/tesseract.js/src/**/*.js",
  "./node_modules/wasm-feature-detect/**",
  "./node_modules/bmp-js/**",
  "./node_modules/zlibjs/**",
  "./node_modules/is-url/**",
  "./node_modules/node-fetch/**",
  "./node_modules/regenerator-runtime/**",
  "./node_modules/@tesseract.js-data/fra/4.0.0/*",
  "./node_modules/@tesseract.js-data/eng/4.0.0/*",
];

const nextConfig: NextConfig = {
  // Modèle de cache classique : pages dynamiques par défaut (données vivantes, sessions).
  cacheComponents: false,
  partialPrefetching: false,
  poweredByHeader: false,
  serverExternalPackages: ["sharp", "@node-rs/argon2", "postgres", "@huggingface/transformers", "onnxruntime-node", "tesseract.js", "ffmpeg-static", "@tesseract.js-data/fra", "@tesseract.js-data/eng"],
  // Taille des fonctions serverless : on ne garde que les binaires Linux x64 et les données OCR utiles
  // Seules ces routes embarquent l'IA locale et/ou ffmpeg + OCR (voir src/server/heavy)
  outputFileTracingIncludes: {
    "/recherche": AI_FILES,
    "/api/v1/search": AI_FILES,
    "/studio/moderation": AI_FILES,
    "/studio/catalogue/**": [...AI_FILES, ...MEDIA_FILES],
    "/proposer": MEDIA_FILES,
    "/api/search/image": MEDIA_FILES,
    "/api/cron/tick": [...AI_FILES, ...MEDIA_FILES],
    "/api/og/**": ["./assets/fonts/**"],
  },
  outputFileTracingExcludes: {
    "/**": [
      "./node_modules/onnxruntime-node/bin/napi-v*/darwin/**",
      "./node_modules/onnxruntime-node/bin/napi-v*/win32/**",
      "./node_modules/onnxruntime-node/bin/napi-v*/linux/arm64/**",
      "./node_modules/onnxruntime-node/bin/napi-v*/linux/x64/libonnxruntime_providers_cuda*",
      "./node_modules/onnxruntime-node/bin/napi-v*/linux/x64/libonnxruntime_providers_tensorrt*",
      "./node_modules/@img/sharp-libvips-linuxmusl-x64/**",
      "./node_modules/@img/sharp-linuxmusl-x64/**",
      "./node_modules/@img/sharp-wasm32/**",
      "./.models/**",
      "./storage/**",
    ],
  },
  devIndicators: false,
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
