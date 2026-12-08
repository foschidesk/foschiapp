import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { logoutAction } from "@/modules/auth/actions";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata = {
  title: "Super Admin",
  robots: { index: false, follow: false },
};

/**
 * Platform super-admin shell. Access is gated twice:
 *   1. proxy.ts checks profiles.is_platform_admin on every /super request
 *   2. This layout re-verifies before rendering (defense in depth)
 */
export default async function SuperLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const supabase = await createClient();
  if (!supabase) redirect("/setup");

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_platform_admin, full_name, email")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.is_platform_admin) redirect("/admin");

  return (
    <div className="flex min-h-dvh flex-col bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-900/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-sm font-bold text-zinc-950">
              ⚡
            </span>
            <div>
              <p className="text-sm font-semibold">FoschiDesk · Super Admin</p>
              <p className="text-[11px] text-zinc-400">Administración global</p>
            </div>
          </div>
          <nav className="flex items-center gap-2">
            <Link
              href="/super"
              className="rounded-lg px-3 py-1.5 text-sm text-zinc-300 hover:bg-zinc-800"
            >
              Empresas
            </Link>
            <Link
              href="/super/site"
              className="rounded-lg px-3 py-1.5 text-sm text-zinc-300 hover:bg-zinc-800"
            >
              Sitio
            </Link>
            <Link
              href="/admin"
              className="rounded-lg px-3 py-1.5 text-sm text-zinc-300 hover:bg-zinc-800"
            >
              Mi panel
            </Link>
            <ThemeToggle />
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-lg border border-zinc-700 px-3 py-1.5 text-sm hover:bg-zinc-800"
              >
                Salir
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {children}
      </main>
    </div>
  );
}
