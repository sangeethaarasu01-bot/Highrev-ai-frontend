import type { TaskStatus } from "@/lib/api/types";

export const TASK_TITLE_MAX_LENGTH = 200;
export const TASK_PROMPT_MAX_LENGTH = 8_000;

export const TASK_STATUS_OPTIONS: Array<{ value: TaskStatus | "all"; label: string }> = [
  { value: "all", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "testing", label: "Testing" },
  { value: "deployment_package_in_review", label: "Deployment package in review" },
];

export function taskStatusLabel(status: TaskStatus): string {
  if (status === "testing") return "Testing";
  if (status === "deployment_package_in_review") return "Deployment package in review";
  return "Draft";
}

export function userInitial(fullName: string): string {
  const trimmed = fullName.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : "?";
}
