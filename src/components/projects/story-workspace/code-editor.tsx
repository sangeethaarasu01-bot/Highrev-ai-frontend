"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { cn } from "cn";
import { ChevronDown } from "lucide-react";
import type { PublicGeneratedArtifact } from "@/lib/api/types";
import { highlight, type TokenKind } from "@/lib/development-output";

const COLORS: Record<TokenKind, string | undefined> = {
  plain: undefined,
  comment: "text-zinc-500",
  string: "text-emerald-300",
  keyword: "text-violet-300",
  number: "text-amber-300",
  tag: "text-sky-300",
  attr: "text-sky-200",
  type: "text-teal-300",
};

const LINE_HEIGHT = 24;
const TEXT = "font-mono text-[13px] leading-6 whitespace-pre [tab-size:4]";

export function CodeEditor({
  title,
  actions,
  value,
  language,
  label,
  errorLines,
  onChange,
  onSave,
}: {
  title: ReactNode;
  actions?: ReactNode;
  value: string;
  language: PublicGeneratedArtifact["language"];
  label: string;
  errorLines?: number[];
  onChange?: (value: string) => void;
  onSave?: () => void;
}) {
  const tokens = useMemo(
    () =>
      highlight(value, language).map((token, index) =>
        token.kind === "plain" ? (
          token.text
        ) : (
          <span key={index} className={COLORS[token.kind]}>
            {token.text}
          </span>
        ),
      ),
    [value, language],
  );
  const lineCount = value.split("\n").length;
  const scroller = useRef<HTMLDivElement>(null);
  const firstError = errorLines?.[0];
  useEffect(() => {
    const element = scroller.current;
    if (!element || !firstError) return;
    const top = (firstError - 1) * LINE_HEIGHT;
    if (top + LINE_HEIGHT > element.clientHeight) element.scrollTop = Math.max(0, top - element.clientHeight / 3);
  }, [firstError]);

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-zinc-800 bg-[#1e1e1e] text-zinc-200">
      <div className="flex min-h-10 shrink-0 items-center justify-between gap-2 border-b border-zinc-700/70 bg-[#252526] px-3 py-1">
        <div className="flex min-w-0 items-center gap-2 text-[13px] font-semibold text-zinc-100">
          <ChevronDown className="size-4 shrink-0" aria-hidden />
          {title}
        </div>
        <div className="flex shrink-0 items-center gap-1">{actions}</div>
      </div>
      <div ref={scroller} className="min-h-0 flex-1 overflow-auto [color-scheme:dark]">
        <div className="flex min-h-full w-max min-w-full">
          <div
            aria-hidden
            className={cn(TEXT, "sticky left-0 z-10 shrink-0 border-r border-zinc-700/70 bg-[#1e1e1e] py-2 text-right text-zinc-500 select-none")}
          >
            {Array.from({ length: lineCount }, (_, index) => (
              <div
                key={index}
                className={cn("min-w-12 pr-3 pl-3", errorLines?.includes(index + 1) && "bg-red-500/30 text-red-200")}
              >
                {index + 1}
              </div>
            ))}
          </div>
          <div className="relative min-w-0 flex-1">
            {errorLines?.map((line, index) => (
              <div
                key={index}
                aria-hidden
                className="absolute inset-x-0 h-6 bg-red-500/20"
                style={{ top: 8 + (line - 1) * LINE_HEIGHT }}
              />
            ))}
            <pre
              role={onChange ? undefined : "region"}
              aria-hidden={onChange ? true : undefined}
              aria-label={onChange ? undefined : label}
              className={cn(TEXT, "relative m-0 px-4 py-2")}
            >
              {tokens}
              {"\n"}
            </pre>
            {onChange ? (
              <textarea
                aria-label={label}
                value={value}
                wrap="off"
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                onChange={(event) => onChange(event.target.value)}
                onKeyDown={(event) => {
                  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
                    event.preventDefault();
                    onSave?.();
                  } else if (event.key === "Tab" && !event.shiftKey && !event.ctrlKey && !event.altKey) {
                    event.preventDefault();
                    const area = event.currentTarget;
                    const { selectionStart, selectionEnd } = area;
                    onChange(`${value.slice(0, selectionStart)}    ${value.slice(selectionEnd)}`);
                    requestAnimationFrame(() => area.setSelectionRange(selectionStart + 4, selectionStart + 4));
                  }
                }}
                className={cn(
                  TEXT,
                  "absolute inset-0 m-0 block size-full resize-none overflow-hidden border-0 bg-transparent px-4 py-2 text-transparent caret-white outline-none selection:bg-sky-400/30",
                )}
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
