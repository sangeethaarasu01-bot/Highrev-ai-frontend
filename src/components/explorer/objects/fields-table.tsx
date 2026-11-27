"use client";

import { ArrowUpDown } from "lucide-react";
import { useMemo, useState } from "react";
import type { PublicFieldMetadata } from "@/lib/api/types";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { PaginationControls } from "@/components/explorer/pagination-controls";
import {
  collectFieldDataTypes,
  filterFieldsByDataType,
  filterFieldsBySearch,
  sortFields,
  type FieldSortKey,
} from "@/lib/object-explorer-utils";

type FieldsTableProps = {
  fields: PublicFieldMetadata[];
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
  isLoading?: boolean;
  errorMessage?: string | null;
  onSelectField: (field: PublicFieldMetadata) => void;
};

export function FieldsTable({
  fields,
  page,
  totalPages,
  total,
  onPageChange,
  isLoading,
  errorMessage,
  onSelectField,
}: FieldsTableProps) {
  const [search, setSearch] = useState("");
  const [dataType, setDataType] = useState("all");
  const [sortKey, setSortKey] = useState<FieldSortKey>("apiName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const dataTypes = useMemo(() => collectFieldDataTypes(fields), [fields]);

  const displayFields = useMemo(() => {
    const searched = filterFieldsBySearch(fields, search);
    const filtered = filterFieldsByDataType(searched, dataType);
    return sortFields(filtered, sortKey, sortDirection);
  }, [dataType, fields, search, sortDirection, sortKey]);

  const toggleSort = (key: FieldSortKey) => {
    if (sortKey === key) {
      setSortDirection((value) => (value === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDirection("asc");
  };

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (errorMessage) {
    return <p className="text-sm text-destructive">{errorMessage}</p>;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search fields (current page)"
          className="max-w-xs"
          aria-label="Search fields"
        />
        <select
          className="h-9 rounded-lg border border-input bg-background px-2 text-sm"
          value={dataType}
          onChange={(event) => setDataType(event.target.value)}
          aria-label="Filter by data type"
        >
          <option value="all">All data types</option>
          {dataTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>

      {displayFields.length === 0 ? (
        <p className="text-sm text-muted-foreground">No fields found for this object.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
                <SortableHeader label="Label" onSort={() => toggleSort("label")} />
                <SortableHeader label="API name" onSort={() => toggleSort("apiName")} />
                <SortableHeader label="Data type" onSort={() => toggleSort("dataType")} />
                <SortableHeader label="Required" onSort={() => toggleSort("required")} />
                <SortableHeader label="Nullable" onSort={() => toggleSort("nullable")} />
                <SortableHeader label="Unique" onSort={() => toggleSort("unique")} />
                <th className="px-3 py-2 font-medium">Reference</th>
              </tr>
            </thead>
            <tbody>
              {displayFields.map((field) => (
                <tr
                  key={field.id}
                  className="cursor-pointer border-b border-border/80 hover:bg-muted/40"
                  onClick={() => onSelectField(field)}
                >
                  <td className="px-3 py-2">{field.label}</td>
                  <td className="px-3 py-2 font-mono text-xs">{field.apiName}</td>
                  <td className="px-3 py-2">
                    <Badge variant="outline">{field.dataType}</Badge>
                  </td>
                  <td className="px-3 py-2">{field.required ? "Yes" : "No"}</td>
                  <td className="px-3 py-2">{field.nullable ? "Yes" : "No"}</td>
                  <td className="px-3 py-2">{field.unique ? "Yes" : "No"}</td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">
                    {field.referenceTargets?.join(", ") ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PaginationControls
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={onPageChange}
      />
    </div>
  );
}

function SortableHeader({
  label,
  onSort,
}: {
  label: string;
  onSort: () => void;
}) {
  return (
    <th className="px-3 py-2 font-medium">
      <button type="button" className="inline-flex items-center gap-1 hover:text-foreground" onClick={onSort}>
        {label}
        <ArrowUpDown className="size-3" />
      </button>
    </th>
  );
}