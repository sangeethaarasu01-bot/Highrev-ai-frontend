import type { LucideIcon } from "lucide-react";
import {
  Boxes,
  CheckSquare,
  FileText,
  FolderKanban,
  Headphones,
  MessageCircle,
  MessageCirclePlus,
  Settings,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";

export type NavItem = {
  title: string;
  href?: string;
  icon: LucideIcon;
  disabled?: boolean;
  badge?: string;
  children?: NavItem[];
};

export const primaryNav: NavItem[] = [
  {
    title: "AI Chat",
    href: "/overview",
    icon: MessageCirclePlus,
  },
  {
    title: "AI Analysis",
    href: "/ai-analysis",
    icon: Sparkles,
  },
  {
    title: "Support",
    icon: Headphones,
    disabled: true,
    badge: "Soon",
  },
  {
    title: "Projects",
    icon: FolderKanban,
    disabled: true,
    badge: "Soon",
  },
  {
    title: "Tasks",
    icon: CheckSquare,
    disabled: true,
    badge: "Soon",
  },
  {
    title: "Testing",
    icon: SlidersHorizontal,
    disabled: true,
    badge: "Soon",
  },
  {
    title: "Documentation",
    href: "/extraction-history",
    icon: FileText,
  },
  {
    title: "Objects & Fields",
    href: "/organization-explorer/objects",
    icon: Boxes,
  },
];

export const footerNav: NavItem[] = [
  {
    title: "Workspace Settings",
    href: "/settings",
    icon: Settings,
  },
  {
    title: "Get Help",
    icon: MessageCircle,
    disabled: true,
    badge: "Soon",
  },
];

export function breadcrumbLabel(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) {
    return "AI Chat";
  }
  const last = segments[segments.length - 1] ?? "";
  return last
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
