import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 text-zinc-700">
      <h1 className="text-2xl font-semibold text-zinc-900">Privacy Policy</h1>
      <p className="mt-4 text-sm leading-relaxed">
        This policy summarizes how TekziIQ / HighRev.ai handles account and
        workspace data during the current preview period.
      </p>
      <ul className="mt-6 list-disc space-y-2 pl-5 text-sm">
        <li>
          Authentication uses HttpOnly session cookies; passwords are stored as
          one-way hashes.
        </li>
        <li>
          Salesforce tokens are encrypted at rest and are not returned in public
          API responses.
        </li>
        <li>
          Workspace data is isolated by membership; access requires an active
          role in that workspace.
        </li>
        <li>
          Email for verification, invitations, and password reset is sent only
          for actions you initiate.
        </li>
      </ul>
      <p className="mt-8 text-sm">
        <Link href="/login" className="text-teal-700 underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}