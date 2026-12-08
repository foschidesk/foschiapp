"use client";

import * as React from "react";
import { AdminSidebar } from "@/components/layout/admin-sidebar";
import { AdminTopbar } from "@/components/layout/admin-topbar";
import { buildNav } from "@/modules/navigation/registry";

/** Client shell: sidebar + topbar + content area. */
export function AdminShell({
  enabledKeys,
  companyName,
  companies,
  activeCompanyId,
  userName,
  primaryColor,
  children,
}: {
  /** Enabled module keys from the server — icons resolve here (client-only). */
  enabledKeys: string[];
  companyName: string;
  companies: Array<{ id: string; name: string; slug: string }>;
  activeCompanyId: string;
  userName: string;
  primaryColor: string;
  children: React.ReactNode;
}) {
  const navItems = React.useMemo(() => buildNav(enabledKeys), [enabledKeys]);

  // Apply tenant brand color as CSS variable for this session.
  React.useEffect(() => {
    if (/^#[0-9a-fA-F]{6}$/.test(primaryColor)) {
      document.documentElement.style.setProperty("--brand", primaryColor);
    }
    return () => {
      document.documentElement.style.removeProperty("--brand");
    };
  }, [primaryColor]);

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <AdminSidebar navItems={navItems} companyName={companyName} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminTopbar
          companies={companies}
          activeCompanyId={activeCompanyId}
          userName={userName}
        />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
