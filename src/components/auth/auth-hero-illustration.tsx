import type { ReactNode } from "react";
import { BookOpen, Check, FileSearch, Gauge, Zap } from "lucide-react";

export function AuthHeroIllustration() {
  return (
    <div className="relative mx-auto aspect-square h-full max-h-[min(22rem,42vh)] w-full max-w-[min(100%,22rem)]">
      <div className="absolute inset-[12%] rounded-full bg-teal-400/20 blur-3xl" />
      <div className="absolute left-[8%] top-[18%] h-32 w-32 rounded-full bg-amber-300/15 blur-3xl" />
      <div className="absolute bottom-[10%] right-[5%] h-36 w-36 rounded-full bg-emerald-400/10 blur-3xl" />

      <FloatTile className="left-[6%] top-[8%] -rotate-8" delay="0s">
        <BookOpen className="size-7 text-teal-200/90" strokeWidth={1.5} />
      </FloatTile>
      <FloatTile className="right-[4%] top-[14%] rotate-6" delay="0.4s">
        <Zap className="size-7 text-amber-200/90" strokeWidth={1.5} />
      </FloatTile>
      <FloatTile className="bottom-[28%] left-[2%] rotate-4" delay="0.8s">
        <Gauge className="size-7 text-sky-200/80" strokeWidth={1.5} />
      </FloatTile>
      <FloatTile className="bottom-[12%] right-[8%] -rotate-5" delay="1.2s">
        <FileSearch className="size-7 text-violet-200/85" strokeWidth={1.5} />
      </FloatTile>

      <div className="absolute left-1/2 top-1/2 flex size-28 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-3xl border border-white/20 bg-white/10 shadow-[0_24px_80px_rgba(0,0,0,0.35)] backdrop-blur-md">
        <PulseWrap>
          <Check className="size-14 text-violet-300" strokeWidth={2.5} />
        </PulseWrap>
      </div>

      <div className="pointer-events-none absolute inset-0 rounded-full border border-dashed border-white/10" />
    </div>
  );
}

function FloatTile({
  className,
  children,
  delay,
}: {
  className: string;
  children: ReactNode;
  delay: string;
}) {
  return (
    <div
      className={`absolute flex size-[4.5rem] items-center justify-center rounded-2xl border border-white/15 bg-white/8 shadow-lg backdrop-blur-sm ${className}`}
      style={{ animation: `auth-float 6s ease-in-out infinite`, animationDelay: delay }}
    >
      {children}
    </div>
  );
}

function PulseWrap({ children }: { children: ReactNode }) {
  return (
    <div style={{ animation: "auth-pulse 3s ease-in-out infinite" }}>{children}</div>
  );
}