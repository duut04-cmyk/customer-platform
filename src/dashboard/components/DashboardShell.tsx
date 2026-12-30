"use client";

import { usePathname } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { usesPrivateInPageHeader } from "@/utils/appPaths";
import { DashboardShellContext } from "./DashboardShellContext";
import DashboardSidebar from "./DashboardSidebar";
import DashboardTopHeader from "./DashboardTopHeader";

type DashboardShellProps = {
  children: React.ReactNode;
};

export default function DashboardShell({ children }: DashboardShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const pathname = usePathname();
  const usesInPageHeader = usesPrivateInPageHeader(pathname);
  const openMobileNav = useCallback(() => setMobileNavOpen(true), []);
  const closeMobileNav = useCallback(() => setMobileNavOpen(false), []);

  const shellContext = useMemo(() => ({ openMobileNav }), [openMobileNav]);

  return (
    <DashboardShellContext.Provider value={shellContext}>
      <div className="flex min-h-screen bg-background">
        <DashboardSidebar mobileOpen={mobileNavOpen} onMobileClose={closeMobileNav} />
        <div className="flex min-w-0 flex-1 flex-col bg-white xl:ml-60">
          {!usesInPageHeader && <DashboardTopHeader onMenuClick={openMobileNav} />}
          <div className="min-h-0 flex-1 overflow-y-auto bg-white">{children}</div>
        </div>
      </div>
    </DashboardShellContext.Provider>
  );
}
