"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { cn } from "cn";
import {
  Check,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Loader2,
  Rocket,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  X,
} from "lucide-react";
import { ErrorAlert, Modal, primaryButton } from "@/components/projects/project-ui";
import { Button } from "@/components/ui/button";
import { useDeployment, useStartDeployment } from "@/hooks/use-deployment";
import { useCodeGenerationJob } from "@/hooks/use-code-generation";
import { errorMessage, isJobRunning } from "@/hooks/use-project-analysis";
import { useSendChatMessage } from "@/hooks/use-story-workspace";
import { useToast } from "@/hooks/use-toast";
import type { Deployment, DeploymentMode, DeploymentRun } from "@/lib/api/deployment";
import type { StoryRef, StoryWorkspace } from "@/lib/api/story-workspace";
import type { PublicGeneratedArtifact, PublicTechnicalDesign, PublicUserStory } from "@/lib/api/types";
import { currentRun, orgKind } from "@/lib/development-output";

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;

/** Deployment state shared by the tab bar, the code view, and the assistant. */
export function useDeploymentController({
  storyRef,
  story,
  design,
  artifacts,
  workspace,
  dirty,
}: {
  storyRef: StoryRef;
  story: PublicUserStory;
  design: PublicTechnicalDesign | undefined;
  artifacts: PublicGeneratedArtifact[];
  workspace: StoryWorkspace;
  dirty: boolean;
}) {
  const { showToast } = useToast();
  const query = useDeployment(storyRef, artifacts.length > 0);
  const job = useCodeGenerationJob(storyRef.scope, design?.id ?? null).data?.job;
  const start = useStartDeployment(storyRef);
  const [confirming, setConfirming] = useState<Deployment | null>(null);
  const [dismissed, setDismissed] = useState<string | null>(null);

  const data = query.data?.deployment;
  const run = currentRun(data);
  const running = run?.status === "running";
  const task = workspace.tasks.code;
  const chatRunning = task?.status === "processing" && task.kind === "chat";

  // Runs already finished when the page opened stay quiet.
  const seen = useRef<{ id: string | undefined } | null>(null);
  const loaded = Boolean(data);
  const latest = data?.latest;
  useEffect(() => {
    if (!loaded) return;
    if (!seen.current) {
      seen.current = { id: latest?.status === "running" ? undefined : latest?.id };
      return;
    }
    if (!latest || latest.status === "running" || seen.current.id === latest.id) return;
    seen.current = { id: latest.id };
    const noun = latest.mode === "deploy" && (latest.status === "succeeded" || latest.phase === "deploying")
      ? "Deployment"
      : "Validation";
    showToast(
      latest.status === "succeeded"
        ? { title: `${noun} succeeded`, description: latest.orgName, variant: "success" }
        : {
            title: `${noun} failed`,
            description: latest.phase === "deploying" ? "See the details for more." : "Nothing was deployed.",
            variant: "error",
          },
    );
  }, [loaded, latest, showToast]);

  const blocked = artifacts.length === 0
    ? "Generate the development output first."
    : !data
    ? query.error
      ? errorMessage(query.error, "The deployment package could not be loaded.")
      : "Preparing the deployment package…"
    : story.completedAt
      ? "Reopen this user story to deploy."
      : design?.status !== "approved"
        ? "Approve the solution design first."
        : !data.org
          ? "Connect a Salesforce org first."
          : data.manifest.components.length === 0
            ? "There are no components to deploy."
            : isJobRunning(job?.status)
              ? "Wait for code generation to finish."
              : chatRunning
                ? "Wait for the assistant to finish."
                : dirty
                  ? "Save or discard your edits first."
                  : running
                    ? "Wait for the current run to finish."
                    : undefined;

  async function begin(mode: DeploymentMode, snapshot: Deployment) {
    if (!snapshot.org) return;
    try {
      await start.mutateAsync({
        mode,
        connectionId: snapshot.org.id,
        fingerprint: snapshot.manifest.fingerprint,
      });
      setConfirming(null);
    } catch (error) {
      if (mode === "validate") {
        showToast({ title: "Unable to start validation", description: errorMessage(error), variant: "error" });
      }
    }
  }

  return {
    storyRef,
    generating: isJobRunning(job?.status),
    data,
    loadError: query.error,
    fetching: query.isFetching,
    run,
    running,
    starting: start.isPending,
    startError: start.error,
    blocked,
    confirming,
    showResults: Boolean(run) && run?.id !== dismissed,
    setShowResults: (show: boolean) => setDismissed(show ? null : (run?.id ?? null)),
    validate: () => {
      if (data && !blocked) void begin("validate", data);
    },
    requestDeploy: () => {
      if (!data || blocked) return;
      start.reset();
      setConfirming(data);
    },
    confirmDeploy: () => {
      if (confirming) void begin("deploy", confirming);
    },
    cancelDeploy: () => setConfirming(null),
  };
}

export type DeploymentController = ReturnType<typeof useDeploymentController>;

export function DeployMenu({ controller }: { controller: DeploymentController }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { data, run, running, starting, blocked } = controller;

  useEffect(() => {
    if (!open) return;
    ref.current?.querySelector<HTMLElement>("[role=menuitem]:not(:disabled)")?.focus();
    const onPointerDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        ref.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const options = [
    {
      label: "Validate",
      detail: "Check the package against Salesforce without changing anything.",
      icon: <ShieldCheck />,
      onSelect: controller.validate,
    },
    {
      label: "Deploy",
      detail: "Validate first, then deploy if there are no errors.",
      icon: <Rocket />,
      onSelect: controller.requestDeploy,
    },
  ];

  return (
    <div ref={ref} className="relative ml-auto shrink-0">
      <Button
        type="button"
        size="lg"
        className={cn("px-3.5", primaryButton)}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={running || starting}
        onClick={() => setOpen((value) => !value)}
      >
        {running
          ? run?.phase === "deploying"
            ? "Deploying…"
            : "Validating…"
          : "Deploy to Salesforce"}
        {running || starting ? <Loader2 className="animate-spin" /> : <ChevronDown />}
      </Button>
      {open ? (
        <div
          role="menu"
          aria-label="Deploy to Salesforce"
          className="absolute right-0 z-30 mt-1 w-72 overflow-hidden rounded-lg border border-zinc-200 bg-white py-1 shadow-lg"
        >
          {data?.org ? (
            <p className="border-b border-zinc-100 px-3 py-2 text-xs text-zinc-500">
              Target: <span className="font-medium text-zinc-800">{data.org.name}</span> · {orgKind(data.org)}
            </p>
          ) : null}
          {options.map((option) => (
            <button
              key={option.label}
              type="button"
              role="menuitem"
              aria-label={option.label}
              disabled={Boolean(blocked)}
              className="flex w-full gap-3 px-3 py-2.5 text-left outline-none enabled:hover:bg-zinc-50 enabled:focus-visible:bg-zinc-100 disabled:opacity-50"
              onClick={() => {
                setOpen(false);
                option.onSelect();
              }}
            >
              <span className="mt-0.5 text-teal-600 [&_svg]:size-4">{option.icon}</span>
              <span>
                <span className="block text-sm font-medium text-zinc-900">{option.label}</span>
                <span className="block text-xs leading-5 text-zinc-500">{option.detail}</span>
              </span>
            </button>
          ))}
          {blocked ? (
            <div className="space-y-1 border-t border-zinc-100 bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
              <p>{blocked}</p>
              {data && !data.org ? (
                <Link href="/settings/connect" className="font-medium text-teal-700 hover:underline">
                  Connect org
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function DeployDialog({ controller }: { controller: DeploymentController }) {
  const snapshot = controller.confirming;
  if (!snapshot?.org) return null;
  const { org, manifest } = snapshot;
  const modified = manifest.components.filter((item) => item.modifies).length;
  const production = orgKind(org) === "Production";

  return (
    <Modal title="Deploy to Salesforce" onClose={controller.cancelDeploy}>
      <div className="rounded-lg border border-zinc-200 p-3 text-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium break-all">{org.name}</span>
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
              production ? "bg-amber-100 text-amber-900" : "bg-sky-50 text-sky-800",
            )}
          >
            {orgKind(org)}
          </span>
        </div>
        <p className="mt-0.5 text-xs break-all text-zinc-500">{org.username}</p>
      </div>
      {production ? (
        <p className="flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          This is a production org. Changes affect live users as soon as they are deployed.
        </p>
      ) : null}
      <p className="text-sm leading-6 text-zinc-600">
        {plural(manifest.components.length, "component")} will be packaged with <code>package.xml</code> and
        validated in Salesforce. Deployment starts only if validation passes, and any error rolls back the
        whole package.
      </p>
      <ul className="max-h-48 divide-y divide-zinc-100 overflow-y-auto rounded-lg border border-zinc-200 text-sm">
        {manifest.components.map((item) => (
          <li key={`${item.type}:${item.member}`} className="flex items-center justify-between gap-3 px-3 py-1.5">
            <span className="min-w-0 truncate" title={item.member}>
              {item.member}
              {item.modifies ? <span className="ml-2 text-xs text-amber-700">Overwrites existing</span> : null}
            </span>
            <span className="shrink-0 text-xs text-zinc-500">{item.type}</span>
          </li>
        ))}
      </ul>
      <div className="space-y-1 text-xs leading-5 text-zinc-500">
        {modified > 0 ? (
          <p className="text-amber-800">
            {plural(modified, "existing component")} in the org will be overwritten.
          </p>
        ) : null}
        <p>
          {manifest.tests.length > 0
            ? `Apex tests to run: ${manifest.tests.join(", ")}.`
            : "Salesforce's default test behavior for this org applies."}
        </p>
      </div>
      <ErrorAlert error={controller.startError} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={controller.cancelDeploy}>
          Cancel
        </Button>
        <Button
          type="button"
          className={primaryButton}
          disabled={controller.starting}
          onClick={controller.confirmDeploy}
        >
          {controller.starting ? <Loader2 className="animate-spin" /> : <Rocket />}
          Validate and Deploy
        </Button>
      </div>
    </Modal>
  );
}

function runTitle(run: DeploymentRun) {
  if (run.status === "running") {
    if (run.phase === "checking") return "Building the deployment package…";
    return run.phase === "validating" ? `Validating in ${run.orgName}…` : `Deploying to ${run.orgName}…`;
  }
  if (run.status === "succeeded") {
    return run.mode === "deploy" ? `Deployed to ${run.orgName}` : "Validation passed";
  }
  if (run.phase === "deploying") return "Deployment failed";
  return run.mode === "deploy" ? "Validation failed. Nothing was deployed." : "Validation failed";
}

function progressText(run: DeploymentRun) {
  const p = run.progress;
  if (!p) return "";
  if (p.testsTotal > 0) return `${p.testsDone} of ${p.testsTotal} tests run`;
  return p.componentsTotal > 0 ? `${p.componentsDone} of ${p.componentsTotal} components` : "";
}

function Steps({ run }: { run: DeploymentRun }) {
  const steps = [
    { phase: "checking", label: "Package" },
    { phase: "validating", label: "Validate" },
    ...(run.mode === "deploy" ? [{ phase: "deploying", label: "Deploy" }] : []),
  ];
  const at = steps.findIndex((step) => step.phase === run.phase);
  return (
    <ol className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      {steps.map((step, index) => {
        const state =
          run.status === "succeeded" || index < at
            ? "done"
            : index > at
              ? "todo"
              : run.status === "running"
                ? "active"
                : "failed";
        return (
          <li
            key={step.phase}
            className={cn(
              "flex items-center gap-1",
              state === "done" && "text-teal-700",
              state === "active" && "font-medium text-zinc-900",
              state === "failed" && "font-medium text-red-700",
              state === "todo" && "text-zinc-400",
            )}
          >
            {state === "done" ? <Check className="size-3.5" aria-label="Done" /> : null}
            {state === "active" ? <Loader2 className="size-3.5 animate-spin" aria-label="In progress" /> : null}
            {state === "failed" ? <X className="size-3.5" aria-label="Failed" /> : null}
            {state === "todo" ? <span className="size-3 rounded-full border border-zinc-300" aria-label="Not started" /> : null}
            {step.label}
          </li>
        );
      })}
    </ol>
  );
}

export function DeploymentResults({
  controller,
  onOpenFile,
}: {
  controller: DeploymentController;
  onOpenFile: (id: string) => void;
}) {
  const run = controller.run;
  if (!run || !controller.showResults) return null;
  const failed = run.status === "failed";

  return (
    <section
      aria-label="Deployment status"
      className={cn(
        "flex max-h-64 shrink-0 flex-col rounded-lg border",
        failed ? "border-red-200 bg-red-50/60" : "border-zinc-200 bg-zinc-50",
      )}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2">
        <p role="status" className="flex min-w-0 items-center gap-2 text-sm font-medium">
          {run.status === "running" ? (
            <Loader2 className="size-4 shrink-0 animate-spin text-teal-600" aria-hidden />
          ) : failed ? (
            <CircleAlert className="size-4 shrink-0 text-red-600" aria-hidden />
          ) : (
            <CircleCheck className="size-4 shrink-0 text-teal-600" aria-hidden />
          )}
          <span className="truncate">{runTitle(run)}</span>
          {run.status === "running" && progressText(run) ? (
            <span className="shrink-0 text-xs font-normal text-zinc-500">{progressText(run)}</span>
          ) : null}
        </p>
        <div className="ml-auto flex items-center gap-2">
          <Steps run={run} />
          {run.status !== "running" ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Hide deployment status"
              onClick={() => controller.setShowResults(false)}
            >
              <X />
            </Button>
          ) : null}
        </div>
      </div>
      {failed ? (
        <ul className="min-h-0 divide-y divide-red-100 overflow-y-auto border-t border-red-100 bg-white text-sm">
          {run.errorMessage ? <li className="px-3 py-2 break-words text-red-800">{run.errorMessage}</li> : null}
          {run.problems.map((problem, index) => (
            <li key={index} className="px-3 py-2">
              <p className="text-xs font-medium text-zinc-900">
                {problem.artifactId ? (
                  <button
                    type="button"
                    className="text-left text-teal-700 hover:underline"
                    onClick={() => onOpenFile(problem.artifactId!)}
                  >
                    {problem.component}
                    {problem.line ? ` · line ${problem.line}` : ""}
                  </button>
                ) : (
                  problem.component
                )}
              </p>
              <p className="mt-0.5 text-[13px] leading-5 break-words whitespace-pre-wrap text-zinc-700">
                {problem.message}
              </p>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function runSummary(run: DeploymentRun) {
  if (run.status === "succeeded") {
    return run.mode === "deploy"
      ? "Deployment completed successfully without any errors!"
      : "Validation completed successfully without any errors.";
  }
  const count = run.problems.length;
  const what = run.phase === "deploying" ? "Deployment failed" : "Validation failed";
  const outcome = run.mode === "deploy" && run.phase !== "deploying" ? " Nothing was deployed." : "";
  return `${what}${count > 0 ? ` with ${plural(count, "error")}` : ""}.${outcome}`;
}

function runEvent(run: DeploymentRun) {
  const who = run.author ?? "Someone";
  if (run.mode === "validate") return `${who} validated the package in ${run.orgName}`;
  return run.status === "succeeded"
    ? `${who} deployed packages to ${run.orgName}`
    : `${who} tried to deploy to ${run.orgName}`;
}

export function deploymentTimeline(deployment: Deployment | undefined) {
  return (deployment?.history ?? []).slice(0, 5).reverse().map((run) => ({
    id: run.id,
    at: run.finishedAt ?? run.startedAt,
    content: (
      <div className="space-y-3">
        <p className="text-sm leading-6 text-zinc-800">{runSummary(run)}</p>
        <p className="rounded bg-zinc-100 px-3 py-2 text-center text-xs text-zinc-500">{runEvent(run)}</p>
      </div>
    ),
  }));
}

/** Status card above the assistant input. */
export function DeploymentCard({
  controller,
  onShowResults,
}: {
  controller: DeploymentController;
  onShowResults: () => void;
}) {
  const fix = useSendChatMessage(controller.storyRef);
  const { data, run, blocked, starting } = controller;
  if (!data) return null;

  const card = (tone: string, title: string, detail: string, action?: ReactNode) => (
    <div className={cn("flex items-center justify-between gap-3 rounded-lg border p-3", tone)}>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-zinc-900">{title}</p>
        <p className="mt-0.5 text-xs leading-4 break-words text-zinc-600">{detail}</p>
      </div>
      {action}
    </div>
  );
  const deployButton = (
    <Button type="button" className={primaryButton} disabled={Boolean(blocked) || starting} onClick={controller.requestDeploy}>
      <Rocket />
      Deploy
    </Button>
  );

  if (!run) {
    if (!data.org) {
      return card(
        "border-zinc-200 bg-zinc-50",
        "No org connected",
        "Connect a Salesforce org to validate and deploy.",
        <Link href="/settings/connect" className="shrink-0 text-sm font-medium text-teal-700 hover:underline">
          Connect
        </Link>,
      );
    }
    if (blocked && !starting) return null;
    return card(
      "border-zinc-200 bg-zinc-50",
      "Ready to validate",
      `${plural(data.manifest.components.length, "component")} for ${data.org.name}.`,
      <Button type="button" variant="outline" className="bg-white" disabled={starting} onClick={controller.validate}>
        <ShieldCheck />
        Validate
      </Button>,
    );
  }
  if (run.status === "running") {
    return card(
      "border-zinc-200 bg-zinc-50",
      run.phase === "deploying" ? "Deploying" : "Validating",
      progressText(run) || "This can take a few minutes.",
      <Loader2 className="size-4 shrink-0 animate-spin text-teal-600" aria-hidden />,
    );
  }
  if (run.status === "succeeded") {
    return run.mode === "validate"
      ? card("border-teal-200 bg-teal-50", "Ready to deploy", "All files validated with no errors.", deployButton)
      : card(
          "border-teal-200 bg-teal-50",
          "Deployed",
          `${plural(run.componentCount, "component")} deployed to ${run.orgName}.`,
          <CircleCheck className="size-5 shrink-0 text-teal-600" aria-hidden />,
        );
  }
  return (
    <div className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-3">
      <div>
        <p className="text-sm font-semibold text-zinc-900">
          {run.phase === "deploying" ? "Deployment failed" : "Validation failed"}
        </p>
        <p className="mt-0.5 line-clamp-3 text-xs leading-4 break-words text-zinc-600">
          {run.errorMessage ?? `${plural(run.problems.length, "error")} found. Fix ${run.problems.length === 1 ? "it" : "them"} and try again.`}
        </p>
      </div>
      <ErrorAlert error={fix.error} />
      <div className="flex flex-wrap gap-2">
        {run.problems.length > 0 ? (
          <Button
            type="button"
            size="sm"
            className={primaryButton}
            disabled={Boolean(blocked) || fix.isPending}
            onClick={() =>
              fix.mutate({
                section: "code",
                message: "Fix the errors from the latest Salesforce validation.",
                artifactId: run.problems.find((p) => p.artifactId)?.artifactId,
              })
            }
          >
            <Sparkles />
            Fix with AI
          </Button>
        ) : null}
        <Button type="button" size="sm" variant="outline" className="bg-white" onClick={onShowResults}>
          View details
        </Button>
      </div>
    </div>
  );
}
