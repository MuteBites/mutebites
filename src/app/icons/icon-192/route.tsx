import { appIconResponse } from "@/lib/app-icon";

// Served at /icons/icon-192 — referenced from app/manifest.ts as the
// "any" purpose Android/Chrome install icon. Generated from code (rather
// than a static file) so it's always built consistently from the one
// source mark.
export const contentType = "image/png";
// Built once at build time and served from the CDN — no function run per request.
export const dynamic = "force-static";

export function GET() {
  return appIconResponse({ width: 192, height: 192, borderRadius: 40 });
}
