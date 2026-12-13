// Encodes the mascot clips and pictures listed in src/lib/mascot/manifest.json
// into public/mascot/ — small static files, served straight from the CDN
// (the proxy matcher skips /mascot/, so they never cost a function call).
//
//   node scripts/build-mascot-clips.mjs            # encode what's new or changed
//   node scripts/build-mascot-clips.mjs --force    # re-encode everything
//   node scripts/build-mascot-clips.mjs --prune    # also delete files no entry makes
//
// Sources come from the Flow output folder: MASCOT_SRC, or by default
// ~/flow-agent-out/MuteBitesMascot (only its top-level scene files). Needs
// ffmpeg on PATH (libx264); pictures and posters go through sharp.
//
// video  -> <key>.mp4: a centred square crop (`crop` px, default the full
//           height; `offsetX` px shifts it right, negative left) scaled
//           to 480 x 480, H.264 high, CRF 30, preset slow,
//           yuv420p, no audio, +faststart. If it comes out over 250 KB the
//           CRF steps up (32, 34, 36) until it fits. Plus <key>.webp, the
//           first frame as the poster.
// images -> <key>-1.webp, <key>-2.webp …: each picture centre-cropped to a
//           square, 480 px.
//
// An output newer than its source (and than the manifest) is skipped.
// MASCOT_MANIFEST / MASCOT_OUT point it at another manifest / folder (tests).

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const MANIFEST = process.env.MASCOT_MANIFEST ?? join(ROOT, "src/lib/mascot/manifest.json");
const OUT = process.env.MASCOT_OUT ?? join(ROOT, "public/mascot");
const SRC = process.env.MASCOT_SRC ?? join(homedir(), "flow-agent-out", "MuteBitesMascot");

const SIZE = 480;
const CRFS = [30, 32, 34, 36];
const TARGET_BYTES = 250 * 1024;
const WEBP = { quality: 72, effort: 6 };

const force = process.argv.includes("--force");
const prune = process.argv.includes("--prune");

const { clips } = JSON.parse(readFileSync(MANIFEST, "utf8"));
const manifestTime = statSync(MANIFEST).mtimeMs;
mkdirSync(OUT, { recursive: true });

function fresh(output, source) {
  if (force || !existsSync(output)) return false;
  const t = statSync(output).mtimeMs;
  return t > statSync(source).mtimeMs && t > manifestTime;
}

const kb = (bytes) => `${(bytes / 1024).toFixed(0)} KB`;

function squareFilter(crop, offsetX = 0) {
  const side = crop ? String(crop) : "ih";
  const x = offsetX ? `(iw-${side})/2+(${offsetX})` : `(iw-${side})/2`;
  return `crop=${side}:${side}:${x}:(ih-${side})/2,scale=${SIZE}:${SIZE}:flags=lanczos,setsar=1`;
}

function encodeVideo(source, output, crop, offsetX) {
  for (const crf of CRFS) {
    execFileSync(
      "ffmpeg",
      [
        "-v", "error", "-y",
        "-i", source,
        "-an",
        "-vf", `${squareFilter(crop, offsetX)},format=yuv420p`,
        "-c:v", "libx264",
        "-profile:v", "high",
        "-preset", "slow",
        "-crf", String(crf),
        "-movflags", "+faststart",
        output,
      ],
      { stdio: "inherit" },
    );
    const bytes = statSync(output).size;
    if (bytes <= TARGET_BYTES || crf === CRFS.at(-1)) return { bytes, crf };
  }
}

async function encodePoster(source, output, crop, offsetX) {
  // First frame as PNG on stdout, then sharp makes the small WebP.
  const png = execFileSync(
    "ffmpeg",
    ["-v", "error", "-i", source, "-frames:v", "1", "-vf", squareFilter(crop, offsetX), "-f", "image2pipe", "-c:v", "png", "-"],
    { maxBuffer: 64 * 1024 * 1024 },
  );
  await sharp(png).webp(WEBP).toFile(output);
  return statSync(output).size;
}

async function encodePicture(source, output) {
  await sharp(source).resize(SIZE, SIZE, { fit: "cover", position: "centre" }).webp(WEBP).toFile(output);
  return statSync(output).size;
}

const made = new Set();
const report = [];
let total = 0;

for (const clip of clips) {
  if (clip.kind === "video") {
    const source = join(SRC, clip.source);
    const mp4 = join(OUT, `${clip.key}.mp4`);
    const poster = join(OUT, `${clip.key}.webp`);
    made.add(`${clip.key}.mp4`).add(`${clip.key}.webp`);
    if (!existsSync(source)) {
      report.push(`MISSING ${clip.key}: ${clip.source}`);
      continue;
    }
    let note = "skipped (up to date)";
    if (!fresh(mp4, source)) {
      const { crf } = encodeVideo(source, mp4, clip.crop, clip.offsetX);
      note = `crf ${crf}`;
    }
    if (!fresh(poster, source)) await encodePoster(source, poster, clip.crop, clip.offsetX);
    const v = statSync(mp4).size;
    const p = statSync(poster).size;
    total += v + p;
    report.push(`${clip.key.padEnd(18)} ${kb(v).padStart(7)} + poster ${kb(p).padStart(6)}  ${note}${v > TARGET_BYTES ? "  OVER 250 KB" : ""}`);
  } else if (clip.kind === "images") {
    let i = 0;
    for (const name of clip.sources) {
      i += 1;
      const source = join(SRC, name);
      const file = `${clip.key}-${i}.webp`;
      const output = join(OUT, file);
      made.add(file);
      if (!existsSync(source)) {
        report.push(`MISSING ${clip.key} #${i}: ${name}`);
        continue;
      }
      if (!fresh(output, source)) await encodePicture(source, output);
      const bytes = statSync(output).size;
      total += bytes;
      report.push(`${file.padEnd(22)} ${kb(bytes).padStart(7)}`);
    }
  } else {
    report.push(`UNKNOWN kind for ${clip.key}: ${clip.kind}`);
  }
}

for (const file of readdirSync(OUT)) {
  if (made.has(file)) continue;
  if (prune) {
    unlinkSync(join(OUT, file));
    report.push(`pruned ${file}`);
  } else {
    report.push(`orphan ${file} (no manifest entry; --prune deletes it)`);
  }
}

console.log(report.join("\n"));
console.log(`\n${clips.length} entries, ${kb(total)} in public/mascot`);
