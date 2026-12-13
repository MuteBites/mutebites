import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseWs = supabaseUrl.replace(/^https:/, "wss:");
const isDev = process.env.NODE_ENV !== "production";

/*
 * Content Security Policy — a moderate, standard one. Inline scripts stay
 * allowed ('unsafe-inline') because the theme/splash init scripts and the
 * login page's JSON-LD are inline on purpose (see CLAUDE.md); a nonce-based
 * policy would force every page to render dynamically. Everything else is
 * locked to our own origin plus Supabase (REST + Realtime websocket).
 * 'unsafe-eval' is dev-only (React's dev tooling needs it).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Supabase for admin-uploaded menu photos (Storage, public bucket).
  `img-src 'self' data: blob: ${supabaseUrl}`.trim(),
  "font-src 'self' data:",
  `connect-src 'self' ${supabaseUrl} ${supabaseWs}`.trim(),
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Violations are POSTed here and logged (src/app/api/csp-report/route.ts).
  "report-uri /api/csp-report",
].join("; ");

const nextConfig: NextConfig = {
  // Version-skew protection: each Vercel deploy gets its own id, so a tab
  // opened before a deploy hard-reloads on its next navigation instead of
  // asking the new server for chunks / server actions it no longer has
  // (buttons that silently did nothing until a refresh). See
  // node_modules/next/dist/docs/.../next-config-js/deploymentId.md.
  deploymentId: process.env.VERCEL_DEPLOYMENT_ID,
  experimental: {
    // Client router cache: keep a visited dynamic page for 30 s (the default
    // is 0), so tapping back and forth between tabs / a menu and Home within
    // half a minute reuses it instead of a fresh server render each time —
    // Vercel CPU on the Hobby plan. Server actions that revalidate still
    // clear it, so an admin's or student's own change shows at once.
    // node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/staleTimes.md
    staleTimes: { dynamic: 30 },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Enforced — the same policy College Bites has enforced since 1 Oct
          // 2026. Violations still POST to /api/csp-report. A new external
          // origin must be added above.
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // The mascot clips and pictures (public/mascot, built by
        // scripts/build-mascot-clips.mjs): cache a day, then serve stale
        // for a week while revalidating. Not immutable — a re-encode keeps
        // the same file name.
        source: "/mascot/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
};

export default nextConfig;
