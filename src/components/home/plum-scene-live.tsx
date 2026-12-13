"use client";

import { useEffect, useRef } from "react";
import { getRideLightIST, type RideLight } from "@/lib/date";

const LIGHTS: readonly RideLight[] = ["day", "evening", "night"];
/** About one Home load in five rides through the rain. */
const RAIN_CHANCE = 0.2;

/**
 * Wakes Plum's promo scene: sets `data-seen` on its parent the first time it
 * comes near the screen (so the rider's frame strips, ~470 KB, only load
 * for someone who actually sees the card) and `data-on` while it's on
 * screen (plum-ride.css pauses every animation otherwise). Renders an
 * empty span; the scene is its parent.
 *
 * Also picks the ride's variant after mount, so server and client markup
 * match: `data-light` = day / evening / night by the IST hour
 * (getRideLightIST(), re-read whenever the card comes back on screen) and
 * `data-rain` on about one load in five. `?ride=night|evening|day|rain`
 * (comma-separated to combine, e.g. `?ride=night,rain`) forces them for
 * checking — with the parameter set, it only rains when "rain" is listed.
 */
export function PlumSceneLive() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const scene = ref.current?.parentElement;
    if (!scene) return;

    const forced = new URLSearchParams(window.location.search).get("ride");
    const asked = forced?.split(",").map((s) => s.trim().toLowerCase()) ?? null;
    const forcedLight = LIGHTS.find((l) => asked?.includes(l));
    const rain = asked ? asked.includes("rain") : Math.random() < RAIN_CHANCE;
    if (rain) scene.setAttribute("data-rain", "");
    const light = () => scene.setAttribute("data-light", forcedLight ?? getRideLightIST());
    light();

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          light();
          scene.setAttribute("data-seen", "");
          scene.setAttribute("data-on", "");
        } else {
          scene.removeAttribute("data-on");
        }
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(scene);
    return () => io.disconnect();
  }, []);
  return <span ref={ref} hidden />;
}
