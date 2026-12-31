import type { TestSuiteLastRunResult } from "@/lib/api/types";

export const TEST_SUITE_NAME_MAX_LENGTH = 200;
export const TEST_SUITE_PROMPT_MAX_LENGTH = 8_000;

export const TEST_SUITE_PAGE_SIZE_OPTIONS = [10, 25, 50] as const;

export type TestSuiteListFilter = TestSuiteLastRunResult | "never" | "all";

export const TEST_SUITE_FILTER_OPTIONS: Array<{
  value: TestSuiteListFilter;
  label: string;
}> = [
  { value: "all", label: "All suites" },
  { value: "never", label: "Never run" },
  { value: "passed", label: "Passed" },
  { value: "failed", label: "Failed" },
  { value: "partial", label: "Partial" },
];

export function userInitial(fullName: string): string {
  const trimmed = fullName.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : "?";
}

export function formatLastRun(value: string | null): string {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatLastRunResult(label: string | null): string {
  return label?.trim() || "—";
}
