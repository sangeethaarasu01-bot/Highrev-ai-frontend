"use client";

import { useState, type ReactNode } from "react";
import { cn } from "cn";
import { Check, ChevronDown, ChevronRight, Circle, Ellipsis, FlaskConical, Loader2, Play, RefreshCw, X } from "lucide-react";
import { ActionMenu, ErrorAlert, LoadingLine, primaryButton } from "@/components/projects/project-ui";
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
import { useDeleteTest, useGenerateTests, useRunTests } from "@/hooks/use-story-workspace";
import { useToast } from "@/hooks/use-toast";
import type { TestScenario, TestStatus } from "@/lib/api/story-workspace";
import { formatSavedAt } from "@/lib/solution-design";

const CATEGORIES = [
  ["ui", "UI testing"],
  ["api", "API testing"],
] as const;
const CATEGORY_LABEL = { ui: "UI testing", api: "API testing" };
const STATUS_LABEL: Record<TestStatus, string> = { passed: "Passed", failed: "Failed", not_run: "Not run" };
const FILTERS = [
  ["all", "All tests"],
  ["passed", "Passed"],
  ["failed", "Failed"],
] as const;
const EXPLANATION =
  "AI checks each step against the generated code and metadata. Tests are not executed in a Salesforce org.";

type Shown = TestStatus | "running";

function StatusIcon({ status, round }: { status: Shown; round?: boolean }) {
  const shape = round ? "size-7 rounded-full" : "size-5 rounded";
  const base = cn("flex shrink-0 items-center justify-center", shape);
  if (status === "running") {
    return (
      <span className={base} role="img" aria-label="Running">
        <Loader2 className="size-4 animate-spin text-teal-600" />
      </span>
    );
  }
  if (status === "not_run") {
    return (
      <span className={cn(base, "border border-zinc-300 bg-white text-zinc-400")} role="img" aria-label="Not run">
        <Circle className="size-2 fill-current" />
      </span>
    );
  }
  const passed = status === "passed";
  return (
    <span
      role="img"
      aria-label={STATUS_LABEL[status]}
      className={cn(
        base,
        round
          ? passed
            ? "bg-lime-700 text-white"
            : "bg-red-600 text-white"
          : passed
            ? "border border-lime-600 bg-lime-50 text-lime-700"
            : "border border-red-500 bg-red-50 text-red-600",
      )}
    >
      {passed ? <Check className="size-3.5" /> : <X className="size-3.5" />}
    </span>
  );
}

export function AutomatedTestingTab({
  storyRef,
  story,
  design,
  artifacts,
  workspace,
  chatOpen,
  onToggleChat,
  onGoTo,
  onOpenFile,
}: TabProps & { onOpenFile: (id: string) => void }) {
  const { showToast } = useToast();
  const generate = useGenerateTests(storyRef);
  const run = useRunTests(storyRef);
  const remove = useDeleteTest(storyRef);
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<string[]>([]);

  const { tests } = workspace;
  const task = workspace.tasks.tests;
  const running = task?.status === "processing";
  const generating = generate.isPending || (running && task.kind === "generate");
  const busy = running || generating || run.isPending || remove.isPending;
  const approved = design?.status === "approved";
  const canRun = approved && !story.completedAt && artifacts.length > 0 && !busy;
  const error =
    generate.error ??
    run.error ??
    remove.error ??
    (task && task.kind !== "chat" && task.status === "failed" ? task.errorMessage : null);
  const toggle = <ChatToggle open={chatOpen} onToggle={onToggleChat} />;

  const reset = () => {
    generate.reset();
    run.reset();
    remove.reset();
  };
  const startRun = (ids: string[]) => {
    reset();
    run.mutate(ids);
  };
  const regenerate = () => {
    reset();
    generate.mutate();
  };
  const isRunning = (test: TestScenario) => {
    if (generating) return true;
    const targets = run.isPending ? run.variables : running && task.kind === "run" ? (task.targetIds ?? []) : null;
    return targets !== null && (targets.length === 0 || targets.includes(test.id));
  };

  if (tests.length === 0) {
    return (
      <>
        <Toolbar actions={toggle}>
          <span className="font-medium text-zinc-900">Automated testing</span>
        </Toolbar>
        {generating ? (
          <EmptyState busy title="Creating and running tests…">
            This can take a few minutes. {EXPLANATION}
          </EmptyState>
        ) : !approved ? (
          <NeedsApproval onGoTo={onGoTo} />
        ) : artifacts.length === 0 ? (
          <EmptyState
            icon={<FlaskConical />}
            title="Generate the development output first"
            action={
              <Button type="button" variant="outline" onClick={() => onGoTo("code")}>
                Go to Development output
              </Button>
            }
          >
            Tests are checked against the generated code and metadata.
          </EmptyState>
        ) : (
          <EmptyState
            icon={<FlaskConical />}
            title="No tests yet"
            error={error}
            action={
              <Button type="button" className={primaryButton} disabled={!canRun} onClick={regenerate}>
                <Play />
                Generate and Run Tests
              </Button>
            }
          >
            AI writes test scenarios from the acceptance criteria. {EXPLANATION}
          </EmptyState>
        )}
      </>
    );
  }

  const count = (status: TestStatus) => tests.filter((test) => test.status === status).length;
  const visible = filter === "all" ? tests : tests.filter((test) => test.status === filter);
  const selected = visible.find((test) => test.id === selectedId) ?? visible[0];
  const apexTests = artifacts.filter((file) => file.kind === "apex_test");

  return (
    <>
      <Toolbar
        actions={
          <>
            <Button type="button" size="sm" variant="outline" disabled={!canRun} onClick={() => startRun([])}>
              <RefreshCw className={cn(running && task.kind !== "chat" && "animate-spin")} />
              Re-Run All Tests
            </Button>
            {toggle}
          </>
        }
      >
        <span className="font-medium text-zinc-900">Automated testing</span>
        <span className="text-xs text-zinc-500" title={EXPLANATION}>
          AI review of generated code
        </span>
      </Toolbar>
      <Notice>
        <ErrorAlert error={error} />
        {generating ? <LoadingLine>Creating and running tests. This can take a few minutes.</LoadingLine> : null}
      </Notice>
      <SplitPane
        list={
          <>
            <h2 className="bg-zinc-100 px-4 py-2.5 text-sm font-medium text-zinc-900">Test scenarios</h2>
            <div className="flex gap-3 overflow-x-auto border-b border-zinc-200 px-4 pt-3 text-[13px]">
              {FILTERS.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                  className={cn(
                    "border-b-2 pb-2 whitespace-nowrap",
                    filter === value
                      ? "border-teal-600 font-medium text-teal-700"
                      : "border-transparent text-zinc-500 hover:text-zinc-800",
                  )}
                >
                  {value === "all" ? label : `${label} (${count(value)})`}
                </button>
              ))}
            </div>
            <div className="space-y-2 p-2">
              {apexTests.length > 0 ? (
                <button
                  type="button"
                  onClick={() => onOpenFile(apexTests[0]!.id)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm text-zinc-800 hover:bg-zinc-100"
                >
                  Apex Tests
                  <span className="text-xs text-zinc-500">
                    {apexTests.length} {apexTests.length === 1 ? "class" : "classes"}
                  </span>
                </button>
              ) : null}
              {visible.length === 0 ? (
                <p className="px-2 py-6 text-center text-sm text-zinc-500">No {filter} tests.</p>
              ) : null}
              {CATEGORIES.map(([category, label]) => {
                const group = visible.filter((test) => test.category === category);
                if (group.length === 0) return null;
                const open = !collapsed.includes(category);
                return (
                  <section key={category}>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() =>
                        setCollapsed((list) => (open ? [...list, category] : list.filter((c) => c !== category)))
                      }
                      className="flex w-full items-center gap-1 px-1 py-1.5 text-xs font-medium text-zinc-500 uppercase"
                    >
                      {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
                      <span className="flex-1 text-left">{label}</span>
                      <span className="pr-1">{group.length}</span>
                    </button>
                    {open ? (
                      <ul className="space-y-0.5">
                        {group.map((test) => (
                          <li key={test.id}>
                            <button
                              type="button"
                              aria-pressed={test.id === selected?.id}
                              onClick={() => setSelectedId(test.id)}
                              className={cn(
                                "flex w-full items-start gap-2.5 rounded-lg p-2 text-left text-sm text-zinc-900",
                                test.id === selected?.id ? "bg-teal-50" : "hover:bg-zinc-100",
                              )}
                            >
                              <StatusIcon status={isRunning(test) ? "running" : test.status} />
                              <span className="min-w-0 break-words">{test.title}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </section>
                );
              })}
            </div>
          </>
        }
      >
        {selected ? (
          <ScenarioDetail
            key={selected.id}
            test={selected}
            running={isRunning(selected)}
            actions={
              <>
                <ActionMenu
                  label="Test actions"
                  icon={<Ellipsis />}
                  bordered
                  items={[
                    {
                      label: "Copy test steps",
                      onSelect: () => {
                        const text = [
                          selected.title,
                          selected.criteria,
                          ...selected.steps.map((step, i) => `${i + 1}. ${step.title}: ${step.description}`),
                        ].join("\n");
                        navigator.clipboard.writeText(text).then(
                          () => showToast({ title: "Test steps copied", variant: "success" }),
                          () => showToast({ title: "Could not copy test steps", variant: "error" }),
                        );
                      },
                    },
                    { label: "Regenerate all tests", disabled: !canRun, onSelect: regenerate },
                    {
                      label: "Delete test",
                      destructive: true,
                      disabled: busy || Boolean(story.completedAt),
                      onSelect: () => {
                        reset();
                        remove.mutate(selected.id);
                      },
                    },
                  ]}
                />
                <Button type="button" variant="outline" disabled={!canRun} onClick={() => startRun([selected.id])}>
                  <Play className="fill-current" />
                  {selected.status === "not_run" ? "Run" : "Re-Run"}
                </Button>
              </>
            }
          />
        ) : null}
      </SplitPane>
    </>
  );
}

function ScenarioDetail({
  test,
  running,
  actions,
}: {
  test: TestScenario;
  running: boolean;
  actions: ReactNode;
}) {
  const [expanded, setExpanded] = useState<number[]>(() =>
    test.steps.flatMap((step, index) => (step.status === "failed" ? [index] : [])),
  );
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-4">
        <div className="min-w-0 flex-1 basis-64 space-y-2">
          <h2 className="text-lg font-medium text-zinc-900">{test.title}</h2>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full border border-teal-600 px-2.5 py-0.5 text-teal-700 uppercase">
              {CATEGORY_LABEL[test.category]}
            </span>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 font-medium",
                running || test.status === "not_run"
                  ? "bg-zinc-100 text-zinc-600"
                  : test.status === "passed"
                    ? "bg-lime-700 text-white"
                    : "bg-red-600 text-white",
              )}
            >
              {running ? "Running" : STATUS_LABEL[test.status]}
            </span>
            {test.lastRunAt && !running ? (
              <span className="text-zinc-500">Last run {formatSavedAt(test.lastRunAt)}</span>
            ) : null}
          </div>
        </div>
        <div className="flex items-center gap-2">{actions}</div>
      </div>

      <section className="space-y-1.5">
        <h3 className="text-xs font-medium tracking-wide text-zinc-500 uppercase">Criteria to meet</h3>
        <p className="text-sm leading-6 text-zinc-800">{test.criteria}</p>
      </section>

      {test.summary && !running ? (
        <section className="space-y-1.5">
          <h3 className="text-xs font-medium tracking-wide text-zinc-500 uppercase">Result</h3>
          <p className="text-sm leading-6 text-zinc-800">{test.summary}</p>
        </section>
      ) : null}

      <section className="space-y-3">
        <h3 className="text-xs font-medium tracking-wide text-zinc-500 uppercase">Execution steps</h3>
        <ol>
          {test.steps.map((step, index) => {
            const open = expanded.includes(index);
            const status: Shown = running ? "running" : step.status;
            return (
              <li key={index} className="relative flex gap-3 pb-5 last:pb-0">
                {index < test.steps.length - 1 ? (
                  <span
                    aria-hidden
                    className={cn(
                      "absolute top-7 bottom-0 left-3.5 w-px",
                      status === "passed" ? "bg-lime-600" : "bg-zinc-300",
                    )}
                  />
                ) : null}
                <StatusIcon status={status} round />
                <div className="min-w-0 flex-1 pt-1">
                  <p className="text-sm font-medium text-zinc-900">{step.title}</p>
                  {step.detail && !running ? (
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() =>
                        setExpanded((list) => (open ? list.filter((i) => i !== index) : [...list, index]))
                      }
                      className="mt-1 flex items-start gap-1 text-left text-xs leading-5 text-zinc-600 hover:text-zinc-900"
                    >
                      {open ? (
                        <ChevronDown className="mt-0.5 size-3.5 shrink-0" />
                      ) : (
                        <ChevronRight className="mt-0.5 size-3.5 shrink-0" />
                      )}
                      {step.description || "Details"}
                    </button>
                  ) : (
                    <p className="mt-1 text-xs leading-5 text-zinc-600">{step.description}</p>
                  )}
                  {open && step.detail && !running ? (
                    <p
                      className={cn(
                        "mt-2 rounded-lg px-3 py-2 text-xs leading-5",
                        step.status === "failed" ? "bg-red-50 text-red-800" : "bg-zinc-50 text-zinc-700",
                      )}
                    >
                      {step.detail}
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
