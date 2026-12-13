"use client";

import { useSearchParams } from "next/navigation";

/**
 * "Sign-in didn't go through" when the OAuth callback sent us back with
 * ?error (src/app/auth/callback/route.ts). Read on the client so /login
 * itself can be prerendered (awaiting the page's searchParams made every
 * visit a server render); the page wraps it in <Suspense>.
 */
export function SignInError() {
  const error = useSearchParams().get("error");
  if (!error) return null;
  return (
    <p
      role="alert"
      className="mb-4 rounded-xl bg-brand-soft px-4 py-3 text-center text-sm text-brand-soft-foreground"
    >
      Sign-in didn&apos;t go through — give it another shot.
    </p>
  );
}
