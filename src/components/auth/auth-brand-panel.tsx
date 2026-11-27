import { HighRevLogo } from "@/components/auth/highrev-logo";
import { AuthHeroIllustration } from "@/components/auth/auth-hero-illustration";

export function AuthBrandPanel() {
  return (
    <aside
      className="relative hidden h-full min-h-0 flex-1 flex-col overflow-hidden bg-[#0a1c1b] lg:flex lg:max-w-[52%]"
      aria-hidden
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,rgba(45,212,191,0.12),transparent)]" />
      <div className="relative flex h-full min-h-0 flex-col overflow-hidden px-10 py-10 xl:px-16">
        <HighRevLogo variant="onDark" className="shrink-0 opacity-95" />
        <div className="mt-8 max-w-lg shrink-0 xl:mt-10">
          <h2 className="text-2xl font-semibold leading-snug tracking-tight text-white xl:text-3xl">
            Purpose-Built AI Agents to easily manage your Salesforce.
          </h2>
          <p className="mt-3 text-base text-teal-100/70">
            Document <span className="text-teal-100/40">•</span> Audit{" "}
            <span className="text-teal-100/40">•</span> Monitor
          </p>
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-center pt-4">
          <AuthHeroIllustration />
        </div>
      </div>
    </aside>
  );
}