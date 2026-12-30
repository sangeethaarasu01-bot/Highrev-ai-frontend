export function formatDateTime(iso?: string): string {
  if (!iso) {
    return "—";
  }
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatNumber(value: number | undefined | null): string {
  if (value === undefined || value === null) {
    return "—";
  }
  return new Intl.NumberFormat().format(value);
}

export function jobTypeLabel(jobType: string): string {
  switch (jobType) {
    case "object_metadata":
      return "Objects & Fields";
    case "apex_metadata":
      return "Apex Metadata";
    case "flow_metadata":
      return "Flow Metadata";
    case "security_metadata":
      return "Security Metadata";
    case "lwc_metadata":
      return "LWC Metadata";
    default:
      return jobType;
  }
}

export function snapshotKindLabel(kind: string): string {
  return jobTypeLabel(kind);
}

export function connectionStatusLabel(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}