import Link from "next/link";
import { requireUser, getSessionUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { logoutAction } from "@/modules/auth/actions";
import { ThemeToggle } from "@/components/theme-toggle";
import { getAppName } from "@/lib/env";

export const metadata = {
  title: "Portal del cliente",
  robots: { index: false, follow: false },
};

/**
 * Client portal layout. Shows only what the authenticated user owns:
 * their linked customer records (orders, bookings) — enforced by RLS.
 */
export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const supabase = await createClient();

  const profile = supabase
    ? (
        await supabase
          .from("profiles")
          .select("full_name, email")
          .eq("id", user.id)
          .maybeSingle()
      ).data
    : null;

  const displayName = profile?.full_name || profile?.email || user.email;

  return (
    <div className="flex min-h-dvh flex-col bg-zinc-50 dark:bg-zinc-950">
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/90">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <Link href="/portal" className="flex items-center gap-2 font-semibold">
            <span
              aria-hidden
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand,#4f46e5)] text-sm font-bold text-white"
            >
              F
            </span>
            <span className="text-zinc-900 dark:text-zinc-50">Mi cuenta</span>
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/portal"
              className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Inicio
            </Link>
            <Link
              href="/portal/orders"
              className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Mis pedidos
            </Link>
            <Link
              href="/portal/bookings"
              className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Mis reservas
            </Link>
            <Link
              href="/portal/profile"
              className="hidden rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 sm:block dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Perfil
            </Link>
            <ThemeToggle className="ml-1" />
            <form action={logoutAction}>
              <button
                type="submit"
                className="ml-1 inline-flex h-9 items-center rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                Salir
              </button>
            </form>
          </nav>
        </div>
      </header>

      <div className="border-b border-zinc-200 bg-white px-4 py-2 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
        Hola, {displayName} ·{" "}
        <Link href="/admin" className="font-medium text-[var(--brand,#4f46e5)] hover:underline">
          Panel administrativo
        </Link>{" "}
        · <Link href="/" className="hover:underline">{getAppName()}</Link>
      </div>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        {children}
      </main>

      <footer className="border-t border-zinc-200 py-6 text-center text-xs text-zinc-400 dark:border-zinc-800">
        Portal seguro · Tus datos están asociados solo a tu cuenta
      </footer>
    </div>
  );
}

export { getSessionUser };
