/**
 * Detect Next.js `redirect()` errors (digest form used by App Router).
 * Safe to import from client components and error boundaries.
 */
export function parseNextRedirect(
  err: unknown
): { type: "push" | "replace"; url: string } | null {
  if (typeof err !== "object" || err === null) return null;
  const digest = (err as { digest?: unknown }).digest;
  if (typeof digest !== "string") return null;
  const parts = digest.split(";");
  if (parts[0] !== "NEXT_REDIRECT") return null;
  const type = parts[1] === "replace" ? "replace" : "push";
  const url = parts[2];
  if (!url || !url.startsWith("/") || url.startsWith("//")) return null;
  return { type, url };
}
