"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * A `<Link>` that prefetches on intent instead of on sight. Plain links
 * prefetch as soon as they scroll into view, so a list of restaurant /
 * dish cards ran a server render per card on every Home or Profile visit
 * (Vercel CPU on the Hobby plan). This one stays unprefetched until the
 * pointer lands on it (hover, or the start of a tap) or it gets keyboard
 * focus, then falls back to the default prefetch — the pattern from
 * node_modules/next/dist/docs/01-app/02-guides/prefetching.md
 * ("Hover-triggered prefetch"). Use it for long lists of dynamic pages;
 * keep plain `<Link>` for a handful of nav links.
 */
export function IntentLink({
  onPointerEnter,
  onFocus,
  ...props
}: Omit<ComponentProps<typeof Link>, "prefetch">) {
  const [active, setActive] = useState(false);
  return (
    <Link
      {...props}
      prefetch={active ? null : false}
      onPointerEnter={(e) => {
        setActive(true);
        onPointerEnter?.(e);
      }}
      onFocus={(e) => {
        setActive(true);
        onFocus?.(e);
      }}
    />
  );
}
