"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { logoutAction } from "@/modules/auth/actions";
import { switchCompanyAction } from "@/modules/company/actions";
import { ThemeToggle } from "@/components/theme-toggle";

interface CompanyOption {
  id: string;
  name: string;
  slug: string;
}

export function AdminTopbar({
  companies,
  activeCompanyId,
  userName,
}: {
  companies: CompanyOption[];
  activeCompanyId: string;
  userName: string;
}) {
  const router = useRouter();

  const onSwitch = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const fd = new FormData();
    fd.set("company_id", e.target.value);
    switchCompanyAction(fd).then(() => router.refresh());
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-end gap-3 border-b border-zinc-200 bg-white/90 px-4 backdrop-blur sm:px-6 dark:border-zinc-800 dark:bg-zinc-900/90">
      {companies.length > 1 && (
        <label className="hidden sm:block">
          <span className="sr-only">Cambiar empresa</span>
          <select
            value={activeCompanyId}
            onChange={onSwitch}
            className="h-9 max-w-[220px] rounded-lg border border-zinc-200 bg-white px-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          >
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      )}

      <ThemeToggle />

      <div className="flex items-center gap-2">
        <span className="hidden max-w-[160px] truncate text-sm text-zinc-600 sm:block dark:text-zinc-300">
          {userName}
        </span>
        <form
          action={async () => {
            await logoutAction();
          }}
        >
          <button
            type="submit"
            className="inline-flex h-9 items-center rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Salir
          </button>
        </form>
      </div>

      <Link
        href="/portal"
        className="hidden h-9 items-center rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-50 md:inline-flex dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
      >
        Ver portal
      </Link>
    </header>
  );
}
