"use client";

import * as React from "react";
import { parseNextRedirect } from "@/lib/next-redirect";

/**
 * Catches errors that escape route boundaries (root layout, etc.).
 * Must render its own <html>/<body>.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    const redirect = parseNextRedirect(error);
    if (redirect) {
      window.location.replace(redirect.url);
    }
  }, [error]);

  const redirect = parseNextRedirect(error);
  if (redirect) {
    return (
      <html lang="es">
        <body
          style={{
            margin: 0,
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          <p>Redirigiendo…</p>
        </body>
      </html>
    );
  }

  return (
    <html lang="es">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, sans-serif",
          background: "#fafafa",
          color: "#18181b",
        }}
      >
        <h1 style={{ fontSize: "1.125rem", fontWeight: 600 }}>
          Algo salió mal
        </h1>
        <p style={{ fontSize: "0.875rem", color: "#71717a", maxWidth: 360 }}>
          Ocurrió un error inesperado en la aplicación.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          style={{
            background: "#4f46e5",
            color: "#fff",
            border: 0,
            borderRadius: 8,
            padding: "8px 16px",
            fontSize: "0.875rem",
            cursor: "pointer",
          }}
        >
          Reintentar
        </button>
      </body>
    </html>
  );
}
