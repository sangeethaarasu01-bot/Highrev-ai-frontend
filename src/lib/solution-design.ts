import type {
  SalesforceComponentMapping,
  SalesforceComponentType,
  TechnicalDesignResult,
} from "@/lib/api/types";

const TYPE_LABELS: Record<SalesforceComponentType, string> = {
  standard_object: "Standard object",
  custom_object: "Custom object",
  existing_field: "Field",
  new_field: "Field",
  relationship: "Relationship",
  apex_class: "Apex class",
  apex_trigger: "Apex trigger",
  record_triggered_flow: "Record-triggered flow",
  screen_flow: "Screen flow",
  lwc: "Lightning web component",
  validation_rule: "Validation rule",
  permission_set: "Permission set",
  profile: "Profile",
};

const BUILD_TYPES = new Set<SalesforceComponentType>([
  "apex_class",
  "apex_trigger",
  "record_triggered_flow",
  "screen_flow",
  "lwc",
]);

const componentName = (item: SalesforceComponentMapping) =>
  item.parentObjectApiName && !item.apiName.startsWith(`${item.parentObjectApiName}.`)
    ? `${item.parentObjectApiName}.${item.apiName}`
    : item.apiName;

const componentState = (item: SalesforceComponentMapping) =>
  item.existence === "existing" ? (item.reusable ? "existing, reused" : "existing") : "new";

const oneLine = (value: string) => value.replace(/\s*\n\s*/g, " ").trim();
const bullets = (items: string[]) => items.map((item) => `- ${oneLine(item)}`).join("\n");

/** Renders the structured design as the Markdown document shown on the Solution design tab. */
export function designToMarkdown(result: TechnicalDesignResult) {
  const approach = result.implementationApproach;
  const missing = result.missingInformation;
  const out: string[] = [`# ${result.storyTitle}`];
  const section = (title: string, body: string, level = "##") => {
    if (body.trim()) out.push(`${level} ${title}`, body.trim());
  };
  const list = (title: string, items: string[] | undefined, level?: string) =>
    section(title, bullets(items ?? []), level);

  section("Overview", result.storyDescription);
  section("Solution approach", approach.summary);
  if (approach.whatNeedsToBeImplemented !== approach.summary) {
    section("What will be implemented", approach.whatNeedsToBeImplemented);
  }

  const components = result.components ?? [];
  const data = components.filter((item) => !BUILD_TYPES.has(item.componentType));
  list(
    "Data model and configuration",
    data.map(
      (item) =>
        `\`${componentName(item)}\` (${TYPE_LABELS[item.componentType] ?? item.componentType}, ${componentState(item)}): ${item.rationale}`,
    ),
  );
  for (const item of components.filter((entry) => BUILD_TYPES.has(entry.componentType))) {
    section(
      `${componentName(item)} (${componentState(item)})`,
      `*${TYPE_LABELS[item.componentType]}*\n\n${item.rationale}`,
    );
  }

  list("Why each component is required", approach.whyEachComponentIsRequired);
  section(
    "Implementation steps",
    (approach.executionSequence ?? [])
      .map((item, index) => `${index + 1}. ${oneLine(item).replace(/^\d+[.)]\s+/, "")}`)
      .join("\n"),
  );
  list("Dependencies", approach.dependencies);
  section(
    "Acceptance criteria coverage",
    (result.acceptanceCriteriaMappings ?? [])
      .map((item) =>
        [
          `**${oneLine(item.criterion).replaceAll("*", "")}**`,
          bullets(
            [
              item.technicalImplementation,
              `*Validation:* ${item.validationApproach}`,
              item.unmappedReason ? `*Not covered:* ${item.unmappedReason}` : "",
            ].filter(Boolean),
          ),
        ].join("\n\n"),
      )
      .join("\n\n"),
  );
  list("Technical considerations", approach.technicalConsiderations);
  list("Security considerations", approach.securityConsiderations);
  list("Governor limit considerations", approach.governorLimitConsiderations);
  list("Potential risks", approach.potentialRisks);
  list("Assumptions", result.assumptions);

  const open: Array<[string, string[] | undefined]> = [
    ["Missing Salesforce fields", missing?.missingSalesforceFields],
    ["Unclear business rules", missing?.unclearBusinessRules],
    ["Missing permissions", missing?.missingPermissions],
    ["Unclear automation conditions", missing?.unclearAutomationConditions],
    ["Ambiguous requirements", missing?.ambiguousRequirements],
  ];
  if (open.some(([, items]) => items?.length)) {
    out.push("## Open questions");
    for (const [title, items] of open) list(title, items, "###");
  }
  list("Adjustments from org metadata", result.inventoryCorrections);
  return out.join("\n\n");
}

export function formatSavedAt(iso: string) {
  const date = new Date(iso);
  const day = date.getDate();
  const suffix =
    day % 100 >= 11 && day % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][day % 10] ?? "th");
  const month = date.toLocaleString("en-US", { month: "short" });
  const time = date.toLocaleString("en-US", { hour: "2-digit", minute: "2-digit" });
  return `${day}${suffix} ${month}, ${time}`;
}

export function downloadText(fileName: string, content: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function csvCell(value: string) {
  // Keep spreadsheet apps from running cell values as formulas.
  const safe = /^[=+@\t\r]|^-(?![\d.]+$)/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function toCsv(fields: string[], rows: string[][]) {
  return [fields, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}
