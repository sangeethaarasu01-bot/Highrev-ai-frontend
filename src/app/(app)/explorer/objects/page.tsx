import { redirect } from "next/navigation";

export default function LegacyObjectsExplorerRedirect() {
  redirect("/organization-explorer/objects");
}