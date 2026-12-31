"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { cn } from "cn";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const isAiChatHome = pathname === "/overview";
  const isTasksPage = pathname === "/tasks";
  const isStoryWorkspace = /^\/projects\/[^/]+\/user-stories\/[^/]+/.test(pathname ?? "");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  return (
    <div className="flex h-screen overflow-hidden bg-white">
      <AppSidebar
        mobileOpen={mobileNavOpen}
        onMobileClose={() => setMobileNavOpen(false)}
      />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <AppHeader onOpenMobileNav={() => setMobileNavOpen(true)} />
        <main
          className={cn(
            "flex flex-1 flex-col bg-white",
            isAiChatHome
              ? "min-h-0 overflow-hidden p-0"
              : isStoryWorkspace
                ? "min-h-0 overflow-y-auto p-0 lg:overflow-hidden"
                : isTasksPage
                  ? "min-h-0 overflow-hidden px-4 py-6 lg:px-8"
                  : "min-h-0 overflow-y-auto px-4 py-6 lg:px-8",
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}