import Image from "next/image";
import { cn } from "cn";

/** Official Salesforce wordmark (from `public/assets/download (1).png`). */
export const SALESFORCE_LOGO_SRC = "/assets/download (1).png";

const TILE_STYLES = {
  sm: {
    box: "h-14 w-[4.25rem] p-1.5",
  },
  md: {
    box: "h-24 w-[7.25rem] p-2.5",
  },
  lg: {
    box: "h-[7.75rem] w-[11.5rem] p-4",
  },
} as const;

export function SalesforceLogoTile({
  size = "sm",
  className,
}: {
  size?: keyof typeof TILE_STYLES;
  className?: string;
}) {
  const styles = TILE_STYLES[size];
  return (
    <div
      className={cn("relative shrink-0 overflow-hidden", styles.box, className)}
    >
      <Image
        src={SALESFORCE_LOGO_SRC}
        alt="Salesforce"
        fill
        sizes={size === "lg" ? "184px" : size === "md" ? "116px" : "68px"}
        className="object-contain"
        priority={size === "lg"}
      />
    </div>
  );
}
