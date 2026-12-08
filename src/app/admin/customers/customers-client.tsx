"use client";

import * as React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search } from "lucide-react";

/** Debounced search box bound to ?q= in the URL. */
export function CustomersClient({ q }: { q: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = React.useState(q);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync when external q changes — adjust during render, not in an effect.
  const [prevQ, setPrevQ] = React.useState(q);
  if (prevQ !== q) {
    setPrevQ(q);
    setValue(q);
  }

  const submit = React.useCallback(
    (next: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (next) params.set("q", next);
      else params.delete("q");
      params.delete("page");
      router.replace(`${pathname}?${params.toString()}`);
    },
    [router, pathname, searchParams]
  );

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setValue(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => submit(v), 350);
  };

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        submit(value);
      }}
      className="relative max-w-sm"
    >
      <label htmlFor="customer-search" className="sr-only">
        Buscar clientes
      </label>
      <Search
        aria-hidden
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
      />
      <input
        id="customer-search"
        type="search"
        value={value}
        onChange={onChange}
        placeholder="Buscar por nombre o email…"
        className="h-10 w-full rounded-lg border border-zinc-300 bg-white pl-9 pr-3 text-sm focus:border-[var(--brand,#4f46e5)] focus:outline-none focus:ring-2 focus:ring-[var(--brand,#4f46e5)]/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
      />
    </form>
  );
}
