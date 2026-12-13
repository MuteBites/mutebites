import type { CSSProperties } from "react";
import { PlumSceneLive } from "./plum-scene-live";
import "./plum-ride.css";

/*
 * MuteBites Plum's promo scene (18 Oct 2026; replaced the campus-run PlumScene).
 * "On the way to you": the camera rides alongside the mascot. It sits big on
 * the right, riding in place (plum-ride-rider.webp: 16 frames at 12 fps, cut
 * from the side-on Veo loop by scripts/build-rider-strips.mjs), while three
 * painted layers scroll past at different speeds — sunset sky, the campus
 * skyline with the clock tower, roadside lamps and trees — over the road's
 * dashes, and every few seconds a "Main Gate" sign rides past with the
 * delivery time. Sources in docs/art/plum-promo/new/ride/. Each layer is two
 * tiles wide and slides exactly one tile, so the loop never jumps. Paused
 * off screen / under the splash ([data-on]); reduced motion = still.
 *
 * Variants (13 Dec 2026, CSS only over the same paintings): PlumSceneLive
 * sets `data-light` (day / evening / night by the IST hour) and, on about
 * one load in five, `data-rain`. Evening tints the sky warmer with the sun
 * low; night turns it indigo-plum with stars and a moon, and lights the
 * lamps and headlight brighter; rain adds slanted streaks, a cool wash and
 * puddle shine on the road. `?ride=night,rain` etc. forces them.
 */

/* Stars: [left %, top %, size px, delay s] — kept above the skyline and
   right of the copy. */
const STARS = [
  [44, 9, 2, 0],
  [51, 22, 1.5, 1.3],
  [57, 5, 1.5, 2.1],
  [68, 16, 2, 0.6],
  [74, 6, 1.5, 1.8],
  [80, 21, 1.5, 2.6],
  [86, 10, 2, 0.9],
  [93, 18, 1.5, 1.5],
  [97, 4, 1.5, 2.9],
] as const;

/* Rain: 28 streaks, spread by fixed steps (the same on server and client) so
   even a still frame (reduced motion) reads as rain. */
const DROPS = Array.from({ length: 28 }, (_, i) => ({
  x: ((i * 37) % 100) + 1.5,
  y: (i * 61) % 90,
  dur: 0.55 + ((i * 7) % 5) * 0.04,
  d: ((i * 13) % 20) * 0.03,
}));

export function PlumRide({ time }: { time: string }) {
  return (
    <div aria-hidden="true" className="ride-scene absolute inset-0">
      <PlumSceneLive />
      <span className="ride-layer ride-sky" />
      <span className="ride-sun" />
      <span className="ride-layer ride-skyline" />
      {/* Evening / night / rain light over the sky and skyline only. */}
      <span className="ride-tint" />
      <span className="ride-stars">
        {STARS.map(([x, y, s, d]) => (
          <i
            key={`${x}-${y}`}
            style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, "--d": `${d}s` } as CSSProperties}
          />
        ))}
      </span>
      <span className="ride-moon" />
      <span className="ride-layer ride-roadside" />

      {/* The sign rides past on the roadside, behind the mascot. */}
      <div className="ride-sign">
        <span className="ride-sign-board">
          Main Gate <b>{time}</b>
        </span>
        <span className="ride-sign-post" />
      </div>

      <span className="ride-road" />
      <span className="ride-puddles" />
      <span className="ride-wash" />
      {/* Keeps the copy on the left readable over whatever scrolls past. */}
      <span className="ride-scrim" />

      <div className="ride-rider">
        <span className="ride-beam" />
        <span className="ride-shadow" />
        <svg viewBox="0 0 40 30" className="ride-streaks">
          <line x1="4" y1="8" x2="34" y2="8" style={{ "--d": "0s" } as CSSProperties} />
          <line x1="0" y1="16" x2="30" y2="16" style={{ "--d": "0.25s" } as CSSProperties} />
          <line x1="8" y1="24" x2="36" y2="24" style={{ "--d": "0.5s" } as CSSProperties} />
        </svg>
        <span className="ride-bob">
          <span className="ride-sprite" />
        </span>
      </div>

      <span className="ride-rain">
        {DROPS.map(({ x, y, dur, d }) => (
          <i
            key={`${x}-${y}`}
            style={{ left: `${x}%`, top: `${y}%`, "--dur": `${dur}s`, "--d": `${d}s` } as CSSProperties}
          />
        ))}
      </span>
    </div>
  );
}
