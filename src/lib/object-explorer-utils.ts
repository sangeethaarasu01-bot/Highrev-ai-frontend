import type { PublicFieldMetadata, PublicObjectMetadata } from "@/lib/api/types";

export type ObjectKindFilter = "all" | "standard" | "custom";

export function resolveServerApiNameFilter(search: string): string | undefined {
  const trimmed = search.trim();
  if (!trimmed) {
    return undefined;
  }
  if (/^[A-Za-z0-9_]+$/.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}

export function filterObjectsByLabelOrApiName(
  objects: PublicObjectMetadata[],
  search: string,
  serverApiName?: string,
): PublicObjectMetadata[] {
  const trimmed = search.trim();
  if (!trimmed || serverApiName) {
    return objects;
  }

  const haystack = trimmed.toLowerCase();
  return objects.filter(
    (object) =>
      object.label.toLowerCase().includes(haystack) ||
      object.apiName.toLowerCase().includes(haystack),
  );
}

export function toCustomQuery(
  filter: ObjectKindFilter,
): boolean | undefined {
  switch (filter) {
    case "standard":
      return false;
    case "custom":
      return true;
    default:
      return undefined;
  }
}

export type FieldSortKey =
  | "label"
  | "apiName"
  | "dataType"
  | "required"
  | "nullable"
  | "unique";

export function sortFields(
  fields: PublicFieldMetadata[],
  sortKey: FieldSortKey,
  direction: "asc" | "desc",
): PublicFieldMetadata[] {
  const copy = [...fields];
  copy.sort((a, b) => {
    const left = readFieldSortValue(a, sortKey);
    const right = readFieldSortValue(b, sortKey);
    if (left === right) {
      return 0;
    }
    if (left < right) {
      return direction === "asc" ? -1 : 1;
    }
    return direction === "asc" ? 1 : -1;
  });
  return copy;
}

function readFieldSortValue(
  field: PublicFieldMetadata,
  sortKey: FieldSortKey,
): string | number | boolean {
  switch (sortKey) {
    case "label":
      return field.label.toLowerCase();
    case "apiName":
      return field.apiName.toLowerCase();
    case "dataType":
      return field.dataType.toLowerCase();
    case "required":
      return field.required;
    case "nullable":
      return field.nullable;
    case "unique":
      return field.unique;
    default:
      return field.apiName;
  }
}

export function filterFieldsBySearch(
  fields: PublicFieldMetadata[],
  search: string,
): PublicFieldMetadata[] {
  const trimmed = search.trim().toLowerCase();
  if (!trimmed) {
    return fields;
  }

  return fields.filter(
    (field) =>
      field.label.toLowerCase().includes(trimmed) ||
      field.apiName.toLowerCase().includes(trimmed),
  );
}

export function filterFieldsByDataType(
  fields: PublicFieldMetadata[],
  dataType: string,
): PublicFieldMetadata[] {
  if (!dataType || dataType === "all") {
    return fields;
  }
  return fields.filter(
    (field) => field.dataType.toLowerCase() === dataType.toLowerCase(),
  );
}

export function collectFieldDataTypes(fields: PublicFieldMetadata[]): string[] {
  const set = new Set<string>();
  for (const field of fields) {
    set.add(field.dataType);
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}