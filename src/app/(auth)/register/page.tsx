import { Suspense } from "react";
import { RegisterClient } from "./register-client";

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading…</div>}>
      <RegisterClient />
    </Suspense>
  );
}