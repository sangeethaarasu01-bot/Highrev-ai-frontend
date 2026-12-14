import type { PublicSnapshot, SnapshotKind } from "@/lib/api/types";

export type SummaryCardKey =
  | "objects"
  | "fields"
  | "relationships"
  | "validationRules"
  | "recordTypes"
  | "pageLayouts"
  | "apexClasses"
  | "apexTriggers"
  | "flows"
  | "profiles"
  | "permissionSets"
  | "permissionSetGroups"
  | "lwcBundles";

export type SummaryCardState =
  | { state: "empty"; label: string }
  | {
      state: "value";
      label: string;
      value: number;
      snapshotId: string;
      snapshotStatus: PublicSnapshot["status"];
      warning?: string;
    };

const KIND_FOR_OBJECT: SnapshotKind = "object_metadata";
const KIND_FOR_APEX: SnapshotKind = "apex_metadata";
const KIND_FOR_FLOW: SnapshotKind = "flow_metadata";
const KIND_FOR_SECURITY: SnapshotKind = "security_metadata";
const KIND_FOR_LWC: SnapshotKind = "lwc_metadata";

function latestUsableSnapshot(
  snapshots: PublicSnapshot[],
  kind: SnapshotKind,
): PublicSnapshot | undefined {
  return snapshots.find(
    (snapshot) =>
      snapshot.snapshotKind === kind &&
      (snapshot.status === "completed" || snapshot.status === "failed_partial"),
  );
}

function cardFromSnapshot(
  label: string,
  snapshot: PublicSnapshot | undefined,
  value: number,
): SummaryCardState {
  if (!snapshot) {
    return { state: "empty", label };
  }

  const warning =
    snapshot.status === "failed_partial"
      ? snapshot.errorSummary ??
        "This snapshot completed with partial failures. Counts may be incomplete."
      : undefined;

  return {
    state: "value",
    label,
    value,
    snapshotId: snapshot.id,
    snapshotStatus: snapshot.status,
    warning,
  };
}

export function buildMetadataSummaryCards(
  snapshots: PublicSnapshot[],
): Record<SummaryCardKey, SummaryCardState> {
  const objectSnap = latestUsableSnapshot(snapshots, KIND_FOR_OBJECT);
  const apexSnap = latestUsableSnapshot(snapshots, KIND_FOR_APEX);
  const flowSnap = latestUsableSnapshot(snapshots, KIND_FOR_FLOW);
  const securitySnap = latestUsableSnapshot(snapshots, KIND_FOR_SECURITY);
  const lwcSnap = latestUsableSnapshot(snapshots, KIND_FOR_LWC);

  return {
    objects: cardFromSnapshot("Objects", objectSnap, objectSnap?.objectCount ?? 0),
    fields: cardFromSnapshot("Fields", objectSnap, objectSnap?.fieldCount ?? 0),
    relationships: cardFromSnapshot(
      "Relationships",
      objectSnap,
      objectSnap?.relationshipCount ?? 0,
    ),
    validationRules: cardFromSnapshot(
      "Validation Rules",
      objectSnap,
      objectSnap?.validationRuleCount ?? 0,
    ),
    recordTypes: cardFromSnapshot(
      "Record Types",
      objectSnap,
      objectSnap?.recordTypeCount ?? 0,
    ),
    pageLayouts: cardFromSnapshot(
      "Page Layouts",
      objectSnap,
      objectSnap?.pageLayoutCount ?? 0,
    ),
    apexClasses: cardFromSnapshot(
      "Apex Classes",
      apexSnap,
      apexSnap?.apexClassCount ?? 0,
    ),
    apexTriggers: cardFromSnapshot(
      "Apex Triggers",
      apexSnap,
      apexSnap?.apexTriggerCount ?? 0,
    ),
    flows: cardFromSnapshot("Flows", flowSnap, flowSnap?.flowCount ?? 0),
    profiles: cardFromSnapshot("Profiles", securitySnap, securitySnap?.profileCount ?? 0),
    permissionSets: cardFromSnapshot(
      "Permission Sets",
      securitySnap,
      securitySnap?.permissionSetCount ?? 0,
    ),
    permissionSetGroups: cardFromSnapshot(
      "Permission Set Groups",
      securitySnap,
      securitySnap?.permissionSetGroupCount ?? 0,
    ),
    lwcBundles: cardFromSnapshot(
      "LWC Bundles",
      lwcSnap,
      lwcSnap?.lwcBundleCount ?? 0,
    ),
  };
}

export function isSnapshotSuccessfulDisplay(status: PublicSnapshot["status"]): boolean {
  return status === "completed";
}

export function snapshotStatusDescription(status: PublicSnapshot["status"]): string {
  switch (status) {
    case "completed":
      return "Completed successfully";
    case "failed_partial":
      return "Completed with partial failures";
    case "failed":
      return "Extraction failed";
    case "processing":
      return "Extraction in progress";
    default:
      return status;
  }
}