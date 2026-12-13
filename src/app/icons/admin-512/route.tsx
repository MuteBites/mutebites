import { appIconResponse } from "@/lib/app-icon";

// The admin app's install icon (src/lib/web-manifest.ts → /admin.webmanifest):
// the same mark with an "Admin" pill, so it's distinct on a home screen.
export const contentType = "image/png";
// Built once at build time and served from the CDN — no function run per request.
export const dynamic = "force-static";

export function GET() {
  return appIconResponse({ width: 512, height: 512, borderRadius: 108, markScale: 0.66, label: "Admin" });
}
