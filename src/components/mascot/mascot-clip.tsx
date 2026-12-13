"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { mascotNow, mascotPlaylist, type MascotMedia, type MascotPlaylist, type MascotSpot } from "@/lib/mascot/clips";
import { cn } from "@/lib/utils";

const LAST_KEY = "mutebites.mascot-last";
const SLIDE_MS = 2500;
/** Cross-fade between playlist items (the opacity transition below). */
const FADE_MS = 700;
/** A video that can't play (Low Power Mode, a failed load) holds its poster this long. */
const STILL_MS = 5000;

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
 * A small mascot tile on ivory that rotates through a playlist
 * (src/lib/mascot/clips.ts: the spot's pool, with any live festival's
 * clips and pictures mixed in about every other item). A video loops 2–3
 * times, a picture set shows each picture once (2.5 s apart), then the
 * next item cross-fades in. Decorative.
 *
 * Costs little until it's seen: the server renders the empty tile (no
 * pick, so hydration matches), the playlist is built after mount, and
 * nothing loads until the tile is near the screen — videos are
 * preload="none" behind their ~10 KB poster, and only the next item's
 * poster (or first picture) is fetched ahead. Never more than one <video>
 * at a time: the next item fades in as its poster over the finished clip,
 * and its video mounts only once the old one is gone. It plays and
 * advances only while on screen, the tab is visible and the startup
 * splash is gone; under reduced motion it's one poster, no rotation.
 *
 * The clips' ground is ivory, so the tile is a fixed ivory in both themes
 * (like BrandLogo's), with the same lit edge and amber glow in dark mode so
 * it reads as a tile on purpose. Callers set the size and rounding.
 */
type Layer = {
  id: number;
  media: MascotMedia;
  /** in = fading in as its cover; on = playing; out = finished, under the incoming one. */
  phase: "in" | "on" | "out";
  /** How many times a video loops before moving on. */
  plays: number;
};

const coverOf = (media: MascotMedia) => (media.kind === "video" ? media.poster : media.images[0]);
const randomPlays = () => 2 + Math.floor(Math.random() * 2);

export function MascotClip({ spot, className }: { spot: MascotSpot; className?: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const playlistRef = useRef<MascotPlaylist | null>(null);
  const upcomingRef = useRef<MascotMedia | null>(null);
  const idRef = useRef(0);
  const [show, setShow] = useState<{ layers: Layer[]; size: number } | null>(null);
  const [seen, setSeen] = useState(false);
  const [live, setLive] = useState(false);
  const reduced = useReducedMotion();
  const rotate = !reduced && (show?.size ?? 0) > 1;

  // Build the playlist on the device, after hydration (random + localStorage).
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const now = mascotNow(window.location.search, process.env.NODE_ENV === "production");
      const playlist = mascotPlaylist(spot, now, readLast(spot));
      if (!playlist) return;
      const first = playlist.next();
      writeLast(spot, first.key);
      playlistRef.current = playlist;
      upcomingRef.current = playlist.size > 1 ? playlist.next() : null;
      setShow({ layers: [{ id: idRef.current++, media: first, phase: "on", plays: randomPlays() }], size: playlist.size });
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

  // Fetch the next item's cover ahead (one small image), once this one plays.
  const playingId = show?.layers.find((l) => l.phase === "on")?.id;
  useEffect(() => {
    const next = upcomingRef.current;
    if (!seen || !rotate || playingId === undefined || !next) return;
    const img = new window.Image();
    img.decoding = "async";
    img.src = coverOf(next);
  }, [seen, rotate, playingId]);

  /** The playing item is done: fade the next one in over it. */
  const advance = (id: number) => {
    const playlist = playlistRef.current;
    if (!show || !playlist || !rotate) return;
    const current = show.layers.find((l) => l.id === id && l.phase === "on");
    if (!current || show.layers.some((l) => l.phase === "in")) return;
    const next = upcomingRef.current ?? playlist.next();
    upcomingRef.current = playlist.next();
    writeLast(spot, next.key);
    setShow({
      ...show,
      layers: [
        { ...current, phase: "out" },
        { id: idRef.current++, media: next, phase: "in", plays: randomPlays() },
      ],
    });
  };

  /** The incoming item is fully shown: drop the old one, start the new one. */
  const entered = (id: number) =>
    setShow((s) =>
      s && {
        ...s,
        layers: s.layers.filter((l) => l.phase !== "out").map((l) => (l.id === id ? { ...l, phase: "on" as const } : l)),
      },
    );

  return (
    <div
      ref={boxRef}
      aria-hidden="true"
      className={cn(
        "relative overflow-hidden bg-ivory-300 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.16),0_10px_28px_-10px_var(--glow-amber)]",
        className,
      )}
    >
      {seen &&
        show?.layers.map((layer) => (
          <MascotLayer
            key={layer.id}
            layer={layer}
            live={live && layer.phase === "on"}
            reduced={reduced}
            rotate={rotate}
            onDone={() => advance(layer.id)}
            onEntered={() => entered(layer.id)}
          />
        ))}
    </div>
  );
}

/**
 * One playlist item. The same element lives through in → on → out, so the
 * cover that faded in is the one the video then plays over.
 */
function MascotLayer({
  layer,
  live,
  reduced,
  rotate,
  onDone,
  onEntered,
}: {
  layer: Layer;
  live: boolean;
  reduced: boolean;
  rotate: boolean;
  onDone: () => void;
  onEntered: () => void;
}) {
  const { media, phase } = layer;
  const [ready, setReady] = useState(false);
  // Two frames later, so the transparent start has painted and the fade
  // really runs even when the cover comes straight from cache.
  const markReady = () => requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
  const enteredRef = useRef(onEntered);
  useEffect(() => {
    enteredRef.current = onEntered;
  });

  // Fading in: once the cover has loaded (or after a beat if it never
  // does), fade; hand over when the fade is through.
  const fading = phase === "in";
  useEffect(() => {
    if (!fading) return;
    const late = setTimeout(() => setReady(true), 1500);
    return () => clearTimeout(late);
  }, [fading]);
  useEffect(() => {
    if (!fading || !ready) return;
    // transitionend can be skipped (hidden tab, reduced motion): a timer backs it up.
    const done = setTimeout(() => enteredRef.current(), FADE_MS + 150);
    return () => clearTimeout(done);
  }, [fading, ready]);

  return (
    <div
      className={cn(
        "absolute inset-0 transition-opacity ease-out-expo",
        phase === "in" && !ready ? "opacity-0" : "opacity-100",
      )}
      style={{ transitionDuration: `${FADE_MS}ms` }}
      onTransitionEnd={(e) => {
        if (fading && e.target === e.currentTarget && e.propertyName === "opacity") enteredRef.current();
      }}
    >
      {media.kind === "video" && (
        <>
          <Image
            src={media.poster}
            alt=""
            fill
            unoptimized
            sizes="160px"
            onLoad={markReady}
            onError={markReady}
            className="object-cover"
          />
          {!reduced && phase !== "in" && (
            <ClipVideo src={media.src} poster={media.poster} live={live} plays={rotate ? layer.plays : Infinity} onDone={onDone} />
          )}
        </>
      )}
      {media.kind === "images" && (
        <Slideshow
          images={media.images}
          live={live && !reduced}
          once={rotate}
          onDone={onDone}
          onFirstLoad={markReady}
        />
      )}
    </div>
  );
}

/**
 * The clip, muted and inline. It loops natively (seamless) and counts the
 * wraps; on the last pass `loop` turns off so `ended` fires and the
 * playlist moves on. `plays = Infinity` loops forever (nothing to rotate to).
 */
function ClipVideo({
  src,
  poster,
  live,
  plays,
  onDone,
}: {
  src: string;
  poster: string;
  live: boolean;
  plays: number;
  onDone: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const wraps = useRef(0);
  const lastTime = useRef(0);
  const doneRef = useRef(onDone);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    doneRef.current = onDone;
  });

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.loop = plays > 1 + wraps.current;
  }, [plays]);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    // React sets `muted` as a property only; iOS wants the attribute too
    // before it lets a video play inline without a tap.
    video.muted = true;
    video.setAttribute("muted", "");
    if (live) {
      // A refusal (Low Power Mode, data saver) leaves the poster; it then
      // holds a few seconds like a picture and the playlist moves on.
      video.play().catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "NotAllowedError") setStuck(true);
      });
    } else {
      video.pause();
    }
  }, [live]);

  useEffect(() => {
    if (!stuck || !live || !Number.isFinite(plays)) return;
    const timer = setTimeout(() => doneRef.current(), STILL_MS);
    return () => clearTimeout(timer);
  }, [stuck, live, plays]);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      playsInline
      preload="none"
      disablePictureInPicture
      disableRemotePlayback
      tabIndex={-1}
      onTimeUpdate={(e) => {
        const video = e.currentTarget;
        const t = video.currentTime;
        if (t + 0.25 < lastTime.current) {
          wraps.current++;
          if (wraps.current >= plays - 1) video.loop = false;
        }
        lastTime.current = t;
      }}
      onEnded={() => doneRef.current()}
      onError={() => setStuck(true)}
      className="absolute inset-0 size-full object-cover"
    />
  );
}

/**
 * Pictures cross-fading (opacity only). The timer runs only while `live`;
 * the next picture mounts when it's due and fades in once it has loaded.
 * `once`: after the last picture has had its turn, `onDone` (the playlist
 * moves on); otherwise it loops.
 */
function Slideshow({
  images,
  live,
  once,
  onDone,
  onFirstLoad,
}: {
  images: string[];
  live: boolean;
  once: boolean;
  onDone: () => void;
  onFirstLoad: () => void;
}) {
  const [shown, setShown] = useState(0);
  const [mounted, setMounted] = useState<number[]>([0]);
  const [loaded, setLoaded] = useState<number[]>([]);
  const [due, setDue] = useState<number | null>(null);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });

  useEffect(() => {
    if (!live || due !== null) return;
    const last = shown === images.length - 1;
    if (!once && images.length < 2) return;
    const timer = setTimeout(
      () => {
        if (once && last) {
          doneRef.current();
          return;
        }
        const next = (shown + 1) % images.length;
        if (loaded.includes(next)) {
          setShown(next);
        } else {
          setMounted((m) => (m.includes(next) ? m : [...m, next]));
          setDue(next);
        }
      },
      // A one-picture set still holds long enough to register.
      once && images.length === 1 ? SLIDE_MS * 2 : SLIDE_MS,
    );
    return () => clearTimeout(timer);
  }, [live, once, images.length, shown, loaded, due]);

  const onLoad = (i: number) => {
    if (i === 0) onFirstLoad();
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
      onError={() => onLoad(i)}
      className={cn(
        "object-cover motion-safe:transition-opacity motion-safe:duration-700 motion-safe:ease-out-expo",
        i === shown ? "opacity-100" : "opacity-0",
      )}
    />
  ));
}
