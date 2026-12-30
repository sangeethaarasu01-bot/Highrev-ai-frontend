import { Fragment, type ReactNode } from "react";
import { cn } from "cn";

type Block =
  | { type: "heading"; level: number; text: string; id: string }
  | { type: "code"; text: string }
  | { type: "list"; ordered: boolean; start: number; items: string[] }
  | { type: "table"; rows: string[][] }
  | { type: "quote" | "paragraph"; text: string }
  | { type: "rule" };

const BULLET = /^\s*[-*+]\s+(.*)$/;
const NUMBERED = /^\s*(\d+)[.)]\s+(.*)$/;
const HEADING = /^(#{1,6})\s+(.+?)\s*$/;
const FENCE = /^\s*```/;
const RULE = /^\s*(-{3,}|\*{3,})\s*$/;
const ROW = /^\s*\|.*\|\s*$/;

const startsBlock = (line: string) =>
  [BULLET, NUMBERED, HEADING, FENCE, RULE, ROW].some((pattern) => pattern.test(line)) ||
  line.startsWith(">");

function parse(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  const take = (test: (line: string) => boolean) => {
    const taken: string[] = [];
    while (i < lines.length && test(lines[i]!)) taken.push(lines[i++]!);
    return taken;
  };

  while (i < lines.length) {
    const line = lines[i]!;
    const heading = HEADING.exec(line);
    if (!line.trim()) {
      i += 1;
    } else if (FENCE.test(line)) {
      i += 1;
      const body = take((next) => !FENCE.test(next));
      i += 1;
      blocks.push({ type: "code", text: body.join("\n") });
    } else if (heading) {
      i += 1;
      blocks.push({
        type: "heading",
        level: heading[1]!.length,
        text: heading[2]!,
        id: `section-${blocks.length}`,
      });
    } else if (RULE.test(line)) {
      i += 1;
      blocks.push({ type: "rule" });
    } else if (BULLET.test(line)) {
      const items = take((next) => BULLET.test(next)).map((next) => BULLET.exec(next)![1]!);
      blocks.push({ type: "list", ordered: false, start: 1, items });
    } else if (NUMBERED.test(line)) {
      const start = Number(NUMBERED.exec(line)![1]);
      const items = take((next) => NUMBERED.test(next)).map((next) => NUMBERED.exec(next)![2]!);
      blocks.push({ type: "list", ordered: true, start, items });
    } else if (ROW.test(line)) {
      const rows = take((next) => ROW.test(next))
        .map((next) => next.trim().slice(1, -1).split("|").map((cell) => cell.trim()))
        .filter((cells) => !cells.every((cell) => /^:?-+:?$/.test(cell)));
      if (rows.length > 0) blocks.push({ type: "table", rows });
    } else if (line.startsWith(">")) {
      const body = take((next) => next.startsWith(">")).map((next) => next.replace(/^>\s?/, ""));
      blocks.push({ type: "quote", text: body.join("\n") });
    } else {
      i += 1;
      const body = take((next) => Boolean(next.trim()) && !startsBlock(next));
      blocks.push({ type: "paragraph", text: [line, ...body].join("\n") });
    }
  }
  return blocks;
}

function inline(text: string): ReactNode[] {
  return text
    .split(/(`[^`\n]+`|\*\*[^*\n]+?\*\*|(?<![\w*])\*[^\s*](?:[^*\n]*[^\s*])?\*(?![\w*]))/g)
    .map((part, index) => {
      if (index % 2 === 0) return <Fragment key={index}>{part}</Fragment>;
      if (part.startsWith("`")) {
        return (
          <code key={index} className="rounded bg-zinc-100 px-1 py-0.5 font-mono text-[0.85em] break-words text-zinc-800">
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith("**")) {
        return (
          <strong key={index} className="font-semibold text-zinc-950">
            {inline(part.slice(2, -2))}
          </strong>
        );
      }
      return <em key={index}>{inline(part.slice(1, -1))}</em>;
    });
}

export function markdownOutline(source: string) {
  return parse(source).flatMap((block) =>
    block.type === "heading" && block.level === 2
      ? [{ id: block.id, text: block.text.replace(/[`*]/g, "") }]
      : [],
  );
}

const HEADING_CLASS = ["text-2xl", "text-lg", "text-base", "text-sm"];

/** Renders a safe subset of Markdown as React elements. */
export function Markdown({ source, compact }: { source: string; compact?: boolean }) {
  return (
    <div
      className={cn(
        "min-w-0 break-words text-zinc-800",
        compact ? "space-y-2.5 text-sm leading-6" : "space-y-3 text-[15px] leading-7",
      )}
    >
      {parse(source).map((block, index) => {
        switch (block.type) {
          case "heading": {
            const Tag = `h${Math.min(block.level + 1, 6)}` as "h2";
            return (
              <Tag
                key={index}
                id={compact ? undefined : block.id}
                className={cn(
                  "scroll-mt-6 font-semibold text-zinc-950",
                  compact ? "text-sm" : cn(HEADING_CLASS[Math.min(block.level, 4) - 1], "pt-3 first:pt-0"),
                )}
              >
                {inline(block.text)}
              </Tag>
            );
          }
          case "code":
            return (
              <pre
                key={index}
                className="overflow-x-auto rounded-lg bg-zinc-900 p-3 font-mono text-xs leading-5 text-zinc-100"
              >
                <code>{block.text}</code>
              </pre>
            );
          case "list": {
            const items = block.items.map((item, position) => <li key={position}>{inline(item)}</li>);
            return block.ordered ? (
              <ol key={index} start={block.start} className="list-decimal space-y-1.5 pl-5">
                {items}
              </ol>
            ) : (
              <ul key={index} className="list-disc space-y-1.5 pl-5">
                {items}
              </ul>
            );
          }
          case "table":
            return (
              <div key={index} className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr>
                      {block.rows[0]!.map((cell, c) => (
                        <th key={c} className="border border-zinc-200 bg-zinc-50 px-2 py-1 font-medium">
                          {inline(cell)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.slice(1).map((row, r) => (
                      <tr key={r}>
                        {row.map((cell, c) => (
                          <td key={c} className="border border-zinc-200 px-2 py-1">
                            {inline(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "quote":
            return (
              <blockquote key={index} className="border-l-2 border-zinc-300 pl-3 whitespace-pre-wrap text-zinc-600">
                {inline(block.text)}
              </blockquote>
            );
          case "rule":
            return <hr key={index} className="border-zinc-200" />;
          default:
            return (
              <p key={index} className="whitespace-pre-wrap">
                {inline(block.text)}
              </p>
            );
        }
      })}
    </div>
  );
}
