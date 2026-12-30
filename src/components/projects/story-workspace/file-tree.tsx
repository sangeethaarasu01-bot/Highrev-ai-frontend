"use client";

import { useMemo, useState } from "react";
import { cn } from "cn";
import { ChevronDown, ChevronLeft, ChevronRight, File, FileCode2, Folder, FolderOpen, List, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildFileTree, MANIFEST_ID, type TreeFile, type TreeFolder } from "@/lib/development-output";

export type FileMark = "error" | "dirty" | "excluded" | "reused" | "modified" | "planned" | "generating";

const MARKS: Record<FileMark, { label: string; className: string }> = {
  error: { label: "Has errors", className: "bg-red-500" },
  dirty: { label: "Unsaved edits", className: "bg-zinc-500" },
  modified: { label: "Modified", className: "bg-amber-500" },
  excluded: { label: "Excluded from deployment", className: "" },
  reused: { label: "Reused from the org", className: "" },
  planned: { label: "Not generated yet", className: "" },
  generating: { label: "Generating", className: "" },
};

export function FileTree({
  files,
  selectedId,
  marks,
  onSelect,
  onCollapse,
}: {
  files: TreeFile[];
  selectedId: string | undefined;
  marks: Map<string, FileMark>;
  onSelect: (id: string) => void;
  onCollapse: () => void;
}) {
  const tree = useMemo(() => buildFileTree(files), [files]);
  const [closed, setClosed] = useState<Set<string>>(new Set());

  const toggle = (path: string) =>
    setClosed((current) => {
      const next = new Set(current);
      if (!next.delete(path)) next.add(path);
      return next;
    });

  const render = (folder: TreeFolder, depth: number) => (
    <ul className="relative">
      {depth > 0 ? (
        <li aria-hidden className="absolute inset-y-0 border-l border-zinc-200" style={{ left: 3 + depth * 8 }} />
      ) : null}
      {folder.folders.map((child) => {
        const open = !closed.has(child.path);
        return (
          <li key={child.path}>
            <button
              type="button"
              aria-expanded={open}
              title={child.path}
              onClick={() => toggle(child.path)}
              style={{ paddingLeft: 4 + depth * 8 }}
              className="flex w-full items-center gap-1 rounded py-1 pr-2 text-left text-[13px] text-zinc-700 hover:bg-zinc-100"
            >
              {open ? <ChevronDown className="size-3.5 shrink-0 text-zinc-400" /> : <ChevronRight className="size-3.5 shrink-0 text-zinc-400" />}
              {open ? <FolderOpen className="size-4 shrink-0 text-zinc-400" /> : <Folder className="size-4 shrink-0 text-zinc-400" />}
              <span className="truncate">{child.name}</span>
            </button>
            {open ? render(child, depth + 1) : null}
          </li>
        );
      })}
      {folder.files.map((file) => {
        const mark = marks.get(file.id);
        const selected = file.id === selectedId;
        const muted = mark === "excluded" || mark === "reused" || Boolean(file.planned);
        const dot = file.name.indexOf(".");
        const stem = dot > 0 ? file.name.slice(0, dot) : file.name;
        const extension = dot > 0 ? file.name.slice(dot) : "";
        const Icon = mark === "generating" ? Loader2 : file.id === MANIFEST_ID ? FileCode2 : File;
        return (
          <li key={file.id}>
            <button
              type="button"
              aria-current={selected ? "true" : undefined}
              aria-label={mark && MARKS[mark].className ? `${file.name} ${MARKS[mark].label}` : file.name}
              title={mark ? `${file.path} (${MARKS[mark].label})` : file.path}
              onClick={() => onSelect(file.id)}
              style={{ paddingLeft: 14 + depth * 8 }}
              className={cn(
                "flex w-full items-center gap-1.5 rounded py-1 pr-2 text-left text-[13px]",
                selected ? "bg-zinc-200/70 font-medium text-zinc-900" : "text-zinc-700 hover:bg-zinc-100",
                muted && !selected && (file.planned ? "text-zinc-500" : "text-zinc-400"),
              )}
            >
              <Icon
                className={cn(
                  "size-3.5 shrink-0",
                  file.id === MANIFEST_ID || mark === "generating" ? "text-teal-600" : "text-zinc-400",
                  mark === "generating" && "animate-spin",
                )}
              />
              <span className={cn("flex min-w-0 flex-1", mark === "excluded" && "line-through")}>
                {/* Keep the extension visible so sibling files stay distinguishable. */}
                <span className="truncate">{stem}</span>
                <span className="max-w-[55%] shrink-0 truncate">{extension}</span>
              </span>
              {mark && MARKS[mark].className ? (
                <span role="img" aria-label={MARKS[mark].label} className={cn("size-2 shrink-0 rounded-full", MARKS[mark].className)} />
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <nav
      aria-label="File tree"
      className="flex max-h-64 shrink-0 flex-col border-b border-zinc-200 md:max-h-none bg-zinc-50/50 md:w-64 md:border-r md:border-b-0 xl:w-72 2xl:w-80"
    >
      <div className="flex h-11 shrink-0 items-center justify-between px-3">
        <span className="flex items-center gap-2 text-xs text-zinc-500">
          <List className="size-3.5" aria-hidden />
          File tree
        </span>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Hide file tree" title="Hide file tree" onClick={onCollapse}>
          <ChevronLeft />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-3">{render(tree, 0)}</div>
    </nav>
  );
}
