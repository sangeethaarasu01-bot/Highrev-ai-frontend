import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { LoginClient } from "./login-client";

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginClient />
    </Suspense>
  );
}

function LoginFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="mx-auto h-10 w-48 lg:mx-0" />
      <Skeleton className="h-8 w-3/4" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
    </div>
  );
}