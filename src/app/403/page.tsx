import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export const metadata = { title: "Sin permiso" };

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-zinc-50 px-4 text-center dark:bg-zinc-950">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-300">
        <ShieldAlert aria-hidden className="h-7 w-7" />
      </div>
      <h1 className="mt-4 text-xl font-semibold text-zinc-900 dark:text-zinc-50">
        Sin permiso
      </h1>
      <p className="mt-2 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
        Tu rol no tiene acceso a esta sección. Si creés que es un error,
        contactá al administrador de tu empresa.
      </p>
      <Link
        href="/admin"
        className="mt-6 inline-flex h-10 items-center rounded-lg bg-[var(--brand,#4f46e5)] px-5 text-sm font-medium text-white hover:opacity-90"
      >
        Volver al dashboard
      </Link>
    </div>
  );
}
