import { cn } from "cn";

type HighRevLogoProps = {
  className?: string;
  variant?: "default" | "onDark";
  showWordmark?: boolean;
};

export function HighRevLogo({
  className,
  variant = "default",
  showWordmark = true,
}: HighRevLogoProps) {
  const isDark = variant === "onDark";

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
        className="shrink-0"
      >
        <rect width="36" height="36" rx="10" className={isDark ? "fill-white/10" : "fill-teal-50"} />
        <path
          d="M10 23L18 11L26 23H20.5L18 19.5L15.5 23H10Z"
          className="fill-teal-500"
        />
        <path
          d="M15.5 23H20.5L18 26.5L15.5 23Z"
          className="fill-teal-600"
        />
      </svg>
      {showWordmark ? (
        <span
          className={cn(
            "text-xl font-semibold tracking-tight",
            isDark ? "text-white" : "text-zinc-800",
          )}
        >
          HighRev<span className="font-bold">.ai</span>
        </span>
      ) : null}
    </div>
  );
}