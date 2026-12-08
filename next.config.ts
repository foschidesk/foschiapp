import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Type checking is enforced by `npm run typecheck` (tsc --noEmit) in CI and
  // pre-commit; the in-build duplicate check is skipped because this
  // environment's 2 GB RAM budget OOMs Next's bundled tsc. Do not remove the
  // separate typecheck gate.
  typescript: {
    ignoreBuildErrors: true,
  },
  // Supabase SSR apps render dynamically per request (cookies + tenant context).
  // cacheComponents stays disabled until every data read is explicitly cached.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Restrict image hosts; Supabase storage is added at deploy time via env.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
};

export default nextConfig;
