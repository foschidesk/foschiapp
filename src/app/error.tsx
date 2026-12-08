"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { parseNextRedirect } from "@/lib/next-redirect";

/**
 * Route error boundary. In production, Server Component failures surface
 * as Minified React error #441 with a `digest`. Redirect digests must be
 * followed, not rendered as an error page.
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  React.useEffect(() => {
    const redirect = parseNextRedirect(error);
    if (redirect) {
      if (redirect.type === "replace") router.replace(redirect.url);
      else router.push(redirect.url);
    }
  }, [error, router]);

  const redirect = parseNextRedirect(error);
  if (redirect) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-zinc-50 px-4 dark:bg-zinc-950">
        <p className="text-sm text-zinc-500">Redirigiendo…</p>
        <Link
          href={redirect.url}
          className="text-sm font-medium text-[var(--brand,#4f46e5)] hover:underline"
        >
          Continuar
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-zinc-50 px-4 text-center dark:bg-zinc-950">
      <div className="max-w-md space-y-2">
        <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Algo salió mal
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Ocurrió un error inesperado. Podés reintentar o volver al inicio.
        </p>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-lg bg-[var(--brand,#4f46e5)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Reintentar
        </button>
        <Link
          href="/"
          className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
        >
          Ir al inicio
        </Link>
      </div>
    </div>
  );
}
