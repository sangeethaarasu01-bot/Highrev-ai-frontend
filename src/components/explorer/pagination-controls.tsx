import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

type PaginationControlsProps = {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
};

export function PaginationControls({
  page,
  totalPages,
  total,
  onPageChange,
  disabled,
}: PaginationControlsProps) {
  if (totalPages <= 1 && total === 0) {
    return null;
  }

  return (
    <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-sm">
      <p className="text-muted-foreground">
        Page {page} of {Math.max(totalPages, 1)} · {total} total
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft />
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}