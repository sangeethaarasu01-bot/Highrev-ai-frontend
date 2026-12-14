"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";

const EXPLORER_LINKS = [
  { href: "/organization-explorer/objects", label: "Objects & Fields" },
  { href: "/organization-explorer/object-artifacts", label: "Rules & Layouts" },
  { href: "/organization-explorer/apex", label: "Apex" },
  { href: "/organization-explorer/flows", label: "Flows" },
  { href: "/organization-explorer/lwc", label: "LWC" },
  { href: "/organization-explorer/security", label: "Security" },
] as const;

export function OrganizationExplorerNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-wrap gap-2 border-b border-zinc-200 pb-3">
      {EXPLORER_LINKS.map((link) => {
        const active =
          pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-teal-100 text-teal-900"
                : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}