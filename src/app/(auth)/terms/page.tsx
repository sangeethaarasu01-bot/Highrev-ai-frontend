import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 text-zinc-700">
      <h1 className="text-2xl font-semibold text-zinc-900">Terms of Service</h1>
      <p className="mt-4 text-sm leading-relaxed">
        These terms describe how you may use TekziIQ / HighRev.ai during the
        current preview period. This page is provided for authentication
        flows that link here from sign-in and registration screens.
      </p>
      <ul className="mt-6 list-disc space-y-2 pl-5 text-sm">
        <li>Use the product only for authorized business purposes.</li>
        <li>Protect credentials for your account and connected Salesforce orgs.</li>
        <li>Workspace owners are responsible for inviting the right teammates.</li>
      </ul>
      <p className="mt-8 text-sm">
        <Link href="/login" className="text-teal-700 underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}