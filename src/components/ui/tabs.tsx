"use client";

import type { ReactNode } from "react";
import { cn } from "cn";

export function Tabs({
  value,
  onValueChange,
  items,
  className,
}: {
  value: string;
  onValueChange: (value: string) => void;
  items: Array<{ value: string; label: string }>;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap gap-2 border-b border-border pb-2", className)}>
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          onClick={() => onValueChange(item.value)}
          className={cn(
            "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
            value === item.value
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function TabPanel({ children, hidden }: { children: ReactNode; hidden?: boolean }) {
  if (hidden) {
    return null;
  }
  return <div className="pt-4">{children}</div>;
}