"use client";

import { useState } from "react";
import { cn } from "cn";
import { Database, Download, Pencil, Plus, RefreshCw, Sparkles, Trash2, X } from "lucide-react";
import { ErrorAlert, LoadingLine, primaryButton } from "@/components/projects/project-ui";
import { NeedsApproval } from "@/components/projects/story-workspace/development-output-tab";
import {
  ChatToggle,
  EmptyState,
  Notice,
  SplitPane,
  Toolbar,
  type TabProps,
} from "@/components/projects/story-workspace/workspace-ui";
import { Button } from "@/components/ui/button";
import { useGenerateRecords, useSaveRecords } from "@/hooks/use-story-workspace";
import { useToast } from "@/hooks/use-toast";
import type { DataRecordSet } from "@/lib/api/story-workspace";
import { downloadText, toCsv } from "@/lib/solution-design";

const MAX_ROWS = 50;

export function DataRecordsTab({ storyRef, story, design, workspace, chatOpen, onToggleChat, onGoTo }: TabProps) {
  const { showToast } = useToast();
  const generate = useGenerateRecords(storyRef);
  const save = useSaveRecords(storyRef);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<string[][] | null>(null);

  const { records } = workspace;
  const task = workspace.tasks.records;
  const running = task?.status === "processing";
  const generating = generate.isPending || (running && task.kind === "generate");
  const approved = design?.status === "approved";
  const editable = approved && !story.completedAt;
  const busy = generating || running || save.isPending;
  const error =
    generate.error ?? save.error ?? (task?.kind === "generate" && task.status === "failed" ? task.errorMessage : null);
  const selected = records.find((set) => set.id === selectedId) ?? records[0];
  const toggle = <ChatToggle open={chatOpen} onToggle={onToggleChat} />;

  function persist(next: DataRecordSet[], title: string) {
    generate.reset();
    save.mutate(next, {
      onSuccess: () => {
        setDraft(null);
        showToast({ title, variant: "success" });
      },
    });
  }

  if (!selected) {
    return (
      <>
        <Toolbar actions={toggle}>
          <span className="font-medium text-zinc-900">Data records</span>
        </Toolbar>
        {generating ? (
          <EmptyState busy title="Generating data records…">
            Preparing sample Salesforce records for this story.
          </EmptyState>
        ) : !approved ? (
          <NeedsApproval onGoTo={onGoTo} />
        ) : (
          <EmptyState
            icon={<Database />}
            title={workspace.recordsNote ? "No data records" : "No data records yet"}
            error={error}
            action={
              <Button
                type="button"
                className={primaryButton}
                disabled={!editable || busy}
                onClick={() => generate.mutate()}
              >
                <Sparkles />
                Generate Data Records
              </Button>
            }
          >
            {workspace.recordsNote ||
              "AI prepares the sample records this story needs. You can edit them and export CSV files for Data Loader."}
          </EmptyState>
        )}
      </>
    );
  }

  const rows = draft ?? selected.rows;

  return (
    <>
      <Toolbar
        actions={
          <>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!editable || busy || draft !== null}
              onClick={() => {
                save.reset();
                generate.mutate();
              }}
            >
              <RefreshCw className={cn(generating && "animate-spin")} />
              Regenerate
            </Button>
            {toggle}
          </>
        }
      >
        <span className="font-medium text-zinc-900">Data records</span>
        <span className="text-xs text-zinc-500">Sample data. Nothing is written to your org.</span>
      </Toolbar>
      <Notice>
        <ErrorAlert error={error} />
        {generating ? <LoadingLine>Regenerating data records…</LoadingLine> : null}
      </Notice>
      <SplitPane
        list={
          <div className="py-2">
            <h3 className="px-4 py-1.5 text-xs font-medium tracking-wide text-zinc-500 uppercase">
              Objects in load order
            </h3>
            <ul className="px-2">
              {records.map((set, index) => (
                <li key={set.id}>
                  <button
                    type="button"
                    aria-pressed={set.id === selected.id}
                    disabled={draft !== null && set.id !== selected.id}
                    onClick={() => setSelectedId(set.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm text-zinc-900 disabled:opacity-50",
                      set.id === selected.id ? "bg-teal-50" : "hover:bg-zinc-100",
                    )}
                  >
                    <span className="truncate">
                      {index + 1}. {set.objectApiName}
                    </span>
                    <span className="text-xs text-zinc-500">{set.rows.length}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-medium break-all text-zinc-900">{selected.objectApiName}</h2>
              {selected.purpose ? (
                <p className="mt-1 text-sm leading-6 text-zinc-600">{selected.purpose}</p>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              {draft ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      save.reset();
                      setDraft(null);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className={primaryButton}
                    disabled={busy}
                    onClick={() =>
                      persist(
                        records.map((set) => (set.id === selected.id ? { ...set, rows: draft } : set)),
                        "Records saved",
                      )
                    }
                  >
                    Save
                  </Button>
                </>
              ) : (
                <>
                  {editable ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => {
                          setSelectedId(selected.id);
                          setDraft(selected.rows);
                        }}
                      >
                        <Pencil />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="outline"
                        aria-label={`Delete ${selected.objectApiName} records`}
                        title="Delete these records"
                        disabled={busy}
                        onClick={() =>
                          persist(
                            records.filter((set) => set.id !== selected.id),
                            "Records deleted",
                          )
                        }
                      >
                        <Trash2 />
                      </Button>
                    </>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={selected.rows.length === 0}
                    onClick={() =>
                      downloadText(`${selected.objectApiName}.csv`, toCsv(selected.fields, selected.rows), "text/csv")
                    }
                  >
                    <Download />
                    Export CSV
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-zinc-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-50 text-zinc-600">
                <tr>
                  {selected.fields.map((field) => (
                    <th key={field} className="px-3 py-2 font-medium whitespace-nowrap">
                      {field}
                    </th>
                  ))}
                  {draft ? <th className="w-10" aria-label="Remove" /> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((cell, c) => (
                      <td key={c} className={cn("text-zinc-800", draft ? "p-1" : "px-3 py-2")}>
                        {draft ? (
                          <input
                            aria-label={`${selected.fields[c]} row ${r + 1}`}
                            maxLength={2000}
                            value={cell}
                            className="w-full min-w-32 rounded border border-zinc-200 px-2 py-1 outline-none focus:border-teal-500"
                            onChange={(e) =>
                              setDraft(draft.map((line, i) => (i === r ? line.map((v, j) => (j === c ? e.target.value : v)) : line)))
                            }
                          />
                        ) : (
                          cell || <span className="text-zinc-300">—</span>
                        )}
                      </td>
                    ))}
                    {draft ? (
                      <td className="p-1">
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Remove row ${r + 1}`}
                          onClick={() => setDraft(draft.filter((_, i) => i !== r))}
                        >
                          <X />
                        </Button>
                      </td>
                    ) : null}
                  </tr>
                ))}
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={selected.fields.length} className="px-3 py-6 text-center text-zinc-500">
                      No records for this object.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          {draft ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={draft.length >= MAX_ROWS}
              onClick={() => setDraft([...draft, selected.fields.map(() => "")])}
            >
              <Plus />
              Add row
            </Button>
          ) : null}
        </div>
      </SplitPane>
    </>
  );
}
