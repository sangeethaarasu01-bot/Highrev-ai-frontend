import type { ReactNode } from "react";
import { AuthBrandPanel } from "@/components/auth/auth-brand-panel";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 flex overflow-hidden bg-white">
      <main className="auth-panel-scroll flex h-full min-h-0 w-full flex-1 flex-col items-center justify-center px-6 py-8 sm:px-10 lg:max-w-[48%] lg:px-14 xl:px-20">
        <div className="w-full max-w-[420px]">{children}</div>
      </main>
      <AuthBrandPanel />
    </div>
  );
}