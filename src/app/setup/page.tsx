import { getAppName } from "@/lib/env";

export const metadata = { title: "Configuración requerida" };

/**
 * Shown when NEXT_PUBLIC_SUPABASE_URL / ANON_KEY are missing.
 * Never leaks secret values — only names of the required variables.
 */
export default function SetupPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-zinc-50 px-4 dark:bg-zinc-950">
      <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-4 flex items-center gap-2">
          <span
            aria-hidden
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--brand,#4f46e5)] text-sm font-bold text-white"
          >
            F
          </span>
          <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            {getAppName()} — configuración pendiente
          </h1>
        </div>
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          El servidor no encontró las variables de entorno de Supabase. Completá
          el archivo <code className="rounded bg-zinc-100 px-1 font-mono text-xs dark:bg-zinc-800">.env.local</code> con:
        </p>
        <ul className="mt-4 list-inside list-disc space-y-1.5 text-sm text-zinc-600 dark:text-zinc-300">
          <li>
            <code className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_URL</code>
          </li>
          <li>
            <code className="font-mono text-xs">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>
          </li>
          <li>
            <code className="font-mono text-xs">
              SUPABASE_SERVICE_ROLE_KEY
            </code>{" "}
            (solo servidor)
          </li>
        </ul>
        <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
          Ver <strong>ENVIRONMENT.md</strong> y <strong>DEPLOYMENT.md</strong>{" "}
          en el repositorio para la guía completa. Después reiniciá el servidor.
        </p>
      </div>
    </div>
  );
}
