"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { pickMascot, type MascotMedia, type MascotSpot } from "@/lib/mascot/clips";
import { cn } from "@/lib/utils";

const LAST_KEY = "mutebites.mascot-last";
const SLIDE_MS = 2500;

function readLast(spot: MascotSpot): string | null {
  try {
    const all = JSON.parse(localStorage.getItem(LAST_KEY) ?? "{}") as Record<string, string>;
    return all[spot] ?? null;
  } catch {
    return null;
  }
}

function writeLast(spot: MascotSpot, key: string) {
  try {
    const all = JSON.parse(localStorage.getItem(LAST_KEY) ?? "{}") as Record<string, string>;
    all[spot] = key;
    localStorage.setItem(LAST_KEY, JSON.stringify(all));
  } catch {
    // Storage unavailable (private mode): a repeat now and then is fine.
  }
}

const REDUCE = "(prefers-reduced-motion: reduce)";
function subscribeReduced(onChange: () => void) {
  const query = window.matchMedia(REDUCE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const useReducedMotion = () =>
  useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCE).matches,
    () => true,
  );

/**
 * A small looping mascot clip on an ivory tile (src/lib/mascot/clips.ts
 * picks which: the spot's pool, or the festival that's on). Decorative.
 *
 * Costs nothing until it's seen: the server renders the empty tile (no
 * pick, so hydration matches), the pick happens after mount, and the
 * <video> only mounts once the tile is near the screen — preload="none",
 * a ~10 KB poster first. It plays only while on screen, the tab is visible
 * and the startup splash is gone; under reduced motion it's the poster
 * alone. Picture entries (minor festivals) cross-fade every 2.5 s the same
 * way, loading each next picture only when it's due.
 *
 * The clips' ground is ivory, so the tile is a fixed ivory in both themes
 * (like BrandLogo's), with the same lit edge and amber glow in dark mode so
 * it reads as a tile on purpose. Callers set the size and rounding.
 */
export function MascotClip({ spot, className }: { spot: MascotSpot; className?: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [pick, setPick] = useState<{ media: MascotMedia; start: number } | null>(null);
  const [seen, setSeen] = useState(false);
  const [live, setLive] = useState(false);
  const reduced = useReducedMotion();

  // Pick on the device, after hydration (random + localStorage).
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const media = pickMascot(spot, new Date(), readLast(spot));
      if (!media) return;
      writeLast(spot, media.key);
      const start = media.kind === "images" ? Math.floor(Math.random() * media.images.length) : 0;
      setPick({ media, start });
    });
    return () => cancelAnimationFrame(frame);
  }, [spot]);

  // Live = on screen, tab visible, splash out of the way.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const html = document.documentElement;
    let onScreen = false;
    const update = () => {
      const splash = html.dataset.splash === "play" || html.dataset.splash === "run";
      setLive(onScreen && document.visibilityState === "visible" && !splash);
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        if (onScreen) setSeen(true);
        update();
      },
      { rootMargin: "120px 0px" },
    );
    io.observe(box);
    const splashWatch = new MutationObserver(update);
    splashWatch.observe(html, { attributes: true, attributeFilter: ["data-splash"] });
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      splashWatch.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const media = seen ? pick?.media : undefined;

  return (
    <div
      ref={boxRef}
      aria-hidden="true"
      className={cn(
        "relative overflow-hidden bg-ivory-300 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.16),0_10px_28px_-10px_var(--glow-amber)]",
        className,
      )}
    >
      {media?.kind === "video" &&
        (reduced ? (
          <Image src={media.poster} alt="" fill unoptimized sizes="160px" className="object-cover" />
        ) : (
          <ClipVideo key={media.key} src={media.src} poster={media.poster} live={live} />
        ))}
      {media?.kind === "images" && pick && (
        <Slideshow key={media.key} images={media.images} start={pick.start} live={live && !reduced} />
      )}
    </div>
  );
}

function ClipVideo({ src, poster, live }: { src: string; poster: string; live: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    // React sets `muted` as a property only; iOS wants the attribute too
    // before it lets a video play inline without a tap.
    video.muted = true;
    video.setAttribute("muted", "");
    if (live) {
      // A refusal (Low Power Mode, data saver) leaves the poster — fine.
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [live]);
  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      disablePictureInPicture
      disableRemotePlayback
      tabIndex={-1}
      className="absolute inset-0 size-full object-cover"
    />
  );
}

/**
 * Pictures cross-fading (opacity only). The timer runs only while `live`;
 * the next picture mounts when it's due and fades in once it has loaded.
 */
function Slideshow({ images, start, live }: { images: string[]; start: number; live: boolean }) {
  const [shown, setShown] = useState(start);
  const [mounted, setMounted] = useState<number[]>([start]);
  const [loaded, setLoaded] = useState<number[]>([]);
  const [due, setDue] = useState<number | null>(null);

  useEffect(() => {
    if (!live || images.length < 2 || due !== null) return;
    const timer = setTimeout(() => {
      const next = (shown + 1) % images.length;
      if (loaded.includes(next)) {
        setShown(next);
      } else {
        setMounted((m) => (m.includes(next) ? m : [...m, next]));
        setDue(next);
      }
    }, SLIDE_MS);
    return () => clearTimeout(timer);
  }, [live, images.length, shown, loaded, due]);

  const onLoad = (i: number) => {
    setLoaded((l) => (l.includes(i) ? l : [...l, i]));
    if (due === i) {
      setShown(i);
      setDue(null);
    }
  };

  return mounted.map((i) => (
    <Image
      key={images[i]}
      src={images[i]}
      alt=""
      fill
      unoptimized
      sizes="160px"
      onLoad={() => onLoad(i)}
      className={cn(
        "object-cover motion-safe:transition-opacity motion-safe:duration-700 motion-safe:ease-out-expo",
        i === shown ? "opacity-100" : "opacity-0",
      )}
    />
  ));
}
