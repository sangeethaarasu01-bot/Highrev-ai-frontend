"use client";



import Link from "next/link";

import { usePathname } from "next/navigation";


import { cn } from "cn";

import { Badge } from "@/components/ui/badge";

import { footerNav, primaryNav, type NavItem } from "@/lib/navigation";

import { HighRevLogo } from "@/components/auth/highrev-logo";
import { PanelLeftClose } from "lucide-react";
import { useAppContextStore } from "@/stores/app-context-store";



type AppSidebarProps = {

  mobileOpen: boolean;

  onMobileClose: () => void;

};



function SideNavItem({

  item,

  onNavigate,

}: {

  item: NavItem;

  onNavigate?: () => void;

}) {

  const pathname = usePathname();

  const active = item.href

    ? pathname === item.href || pathname.startsWith(`${item.href}/`)

    : false;



  const content = (

    <>

      <item.icon

        className={cn("size-[1.35rem] shrink-0", active ? "text-teal-700" : "text-zinc-500")}

      />

      <span

        className={cn(

          "max-w-[4.5rem] text-center text-[10px] leading-tight font-medium",

          active ? "text-teal-800" : "text-zinc-600",

        )}

      >

        {item.title}

      </span>

      {item.badge ? (

        <Badge variant="muted" className="absolute -right-0.5 -top-0.5 hidden px-1 text-[9px] lg:inline-flex">

          {item.badge}

        </Badge>

      ) : null}

    </>

  );



  const className = cn(

    "relative flex w-full flex-col items-center gap-1 rounded-xl px-1 py-2 transition-colors",

    active ? "bg-teal-50" : "hover:bg-zinc-50",

    item.disabled && "cursor-not-allowed opacity-55 hover:bg-transparent",

  );



  if (item.disabled || !item.href) {

    return (

      <div className={className} title={item.title}>

        {content}

      </div>

    );

  }



  return (

    <Link href={item.href} onClick={onNavigate} className={className} title={item.title}>

      {content}

    </Link>

  );

}



export function AppSidebar({ mobileOpen, onMobileClose }: AppSidebarProps) {
  const sidebarCollapsed = useAppContextStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useAppContextStore((state) => state.toggleSidebar);

  return (

    <>

      <MobileOverlay mobileOpen={mobileOpen} onMobileClose={onMobileClose} />

      <aside

        className={cn(

          "fixed inset-y-0 left-0 z-40 flex flex-col border-r border-zinc-200 bg-zinc-50/80 transition-[width,transform] duration-200 lg:static lg:shrink-0",

          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",

          sidebarCollapsed
            ? "w-[4.75rem] lg:w-0 lg:border-r-0 lg:overflow-hidden"
            : "w-[4.75rem]",

        )}

      >

        <div className="flex flex-col items-center px-2 pb-3 pt-4">

          <Link href="/overview" onClick={onMobileClose} className="mb-4">

            <HighRevLogo showWordmark={false} />

          </Link>

        </div>



        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-1.5">

          {primaryNav.map((item) => (

            <SideNavItem key={item.title} item={item} onNavigate={onMobileClose} />

          ))}

        </nav>



        <div className="space-y-0.5 border-t border-zinc-200 p-1.5">

          {footerNav.map((item) => (
            <SideNavItem key={item.title} item={item} onNavigate={onMobileClose} />
          ))}

          <button
            type="button"
            onClick={toggleSidebar}
            className="hidden w-full flex-col items-center gap-1 rounded-xl px-1 py-2 text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-800 lg:flex"
            aria-label="Collapse navigation sidebar"
            title="Collapse navigation"
          >
            <PanelLeftClose className="size-[1.35rem] shrink-0" />
            <span className="max-w-[4.5rem] text-center text-[10px] font-medium leading-tight">
              Collapse
            </span>
          </button>

        </div>

      </aside>

    </>

  );

}



function MobileOverlay({

  mobileOpen,

  onMobileClose,

}: {

  mobileOpen: boolean;

  onMobileClose: () => void;

}) {

  if (!mobileOpen) {

    return null;

  }

  return (

    <button

      type="button"

      aria-label="Close navigation"

      className="fixed inset-0 z-30 bg-black/40 lg:hidden"

      onClick={onMobileClose}

    />

  );

}
