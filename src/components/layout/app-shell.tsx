"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { cn } from "cn";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const pathname = usePathname();
  const hubLayout = pathname === "/overview";

  return (
    <div className="flex min-h-screen bg-white">
      <AppSidebar
        mobileOpen={mobileNavOpen}
        onMobileClose={() => setMobileNavOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader onOpenMobileNav={() => setMobileNavOpen(true)} />
        <main
          className={cn(
            "flex flex-1 flex-col bg-white",
            hubLayout ? "px-0 py-0" : "px-4 py-6 lg:px-8",
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}