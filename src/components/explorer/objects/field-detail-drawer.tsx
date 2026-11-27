import { X } from "lucide-react";
import type { PublicFieldMetadata } from "@/lib/api/types";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";

type FieldDetailDrawerProps = {
  field: PublicFieldMetadata | null;
  onClose: () => void;
};

export function FieldDetailDrawer({ field, onClose }: FieldDetailDrawerProps) {
  if (!field) {
    return null;
  }

  return (
    <div
      className="fixed inset-y-0 right-0 z-50 w-full max-w-md border-l border-border bg-background p-5 shadow-lg"
      role="dialog"
      aria-labelledby="field-detail-title"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 id="field-detail-title" className="text-lg font-semibold">
            {field.label}
          </h2>
          <p className="font-mono text-xs text-muted-foreground">{field.apiName}</p>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close">
          <X />
        </Button>
      </div>

      <dl className="space-y-3 text-sm">
        <DetailRow label="Data type" value={field.dataType} />
        <DetailRow label="Required" value={field.required ? "Yes" : "No"} />
        <DetailRow label="Nullable" value={field.nullable ? "Yes" : "No"} />
        <DetailRow label="Unique" value={field.unique ? "Yes" : "No"} />
        <DetailRow label="External ID" value={field.externalId ? "Yes" : "No"} />
        {field.indexed !== undefined ? (
          <DetailRow label="Indexed" value={field.indexed ? "Yes" : "No"} />
        ) : null}
        {field.length !== undefined ? <DetailRow label="Length" value={String(field.length)} /> : null}
        {field.precision !== undefined ? (
          <DetailRow label="Precision" value={String(field.precision)} />
        ) : null}
        {field.scale !== undefined ? <DetailRow label="Scale" value={String(field.scale)} /> : null}
        {field.defaultValue !== undefined ? (
          <DetailRow label="Default value" value={field.defaultValue} />
        ) : null}
        {field.relationshipName ? (
          <DetailRow label="Relationship name" value={field.relationshipName} />
        ) : null}
        {field.referenceTargets?.length ? (
          <DetailRow label="Reference targets" value={field.referenceTargets.join(", ")} />
        ) : null}
        {field.picklistValues?.length ? (
          <DetailRow label="Picklist values" value={field.picklistValues.join(", ")} />
        ) : null}
        <DetailRow label="Updated" value={formatDateTime(field.updatedAt)} />
      </dl>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words">{value}</dd>
    </div>
  );
}