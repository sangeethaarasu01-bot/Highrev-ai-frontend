"use client";

import { useState, type ReactNode } from "react";
import {
  fetchSecurityComponentAccess,
  fetchSecurityFieldPermissions,
  fetchSecurityObjectPermissions,
  fetchSecurityPermissionSets,
  fetchSecurityProfiles,
  fetchSecuritySystemPermissions,
} from "@/lib/api/metadata";
import { MetadataListExplorer } from "@/components/explorer/metadata-list-explorer";
import { KeyValueList, XmlPreview } from "@/components/explorer/metadata-detail-panel";
import type {
  PublicComponentAccessMetadata,
  PublicFieldPermissionMetadata,
  PublicObjectPermissionMetadata,
  PublicPermissionSetMetadata,
  PublicProfileMetadata,
  PublicSystemPermissionMetadata,
} from "@/lib/api/types";

type SecurityTab =
  | "profiles"
  | "permissionSets"
  | "objectPermissions"
  | "fieldPermissions"
  | "systemPermissions"
  | "apexAccess"
  | "visualforceAccess"
  | "tabVisibility"
  | "applicationVisibility";

const TAB_LABELS: { id: SecurityTab; label: string }[] = [
  { id: "profiles", label: "Profiles" },
  { id: "permissionSets", label: "Permission sets" },
  { id: "objectPermissions", label: "Object permissions" },
  { id: "fieldPermissions", label: "Field-level security" },
  { id: "systemPermissions", label: "System permissions" },
  { id: "apexAccess", label: "Apex class access" },
  { id: "visualforceAccess", label: "Visualforce access" },
  { id: "tabVisibility", label: "Tab visibility" },
  { id: "applicationVisibility", label: "Application visibility" },
];

type TabVisibilityRow = {
  id: string;
  profileName: string;
  tab: string;
  visibility: string;
};

type ApplicationVisibilityRow = {
  id: string;
  profileName: string;
  application: string;
  visible: boolean;
  default: boolean;
};

export function SecurityExplorerClient() {
  const [tab, setTab] = useState<SecurityTab>("profiles");

  const disclaimer = (
    <p className="text-xs text-muted-foreground">
      Extracted profile and permission set metadata describe configured permissions only—not a
      user&apos;s effective access.
    </p>
  );

  const tabBar = (
    <div className="flex flex-wrap gap-2">
      {TAB_LABELS.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`rounded-full px-3 py-1.5 text-sm font-medium ${
            tab === item.id ? "bg-teal-100 text-teal-900" : "bg-zinc-100 text-zinc-600"
          }`}
          onClick={() => setTab(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );

  const shell = (content: ReactNode) => (
    <div className="space-y-3">
      {tabBar}
      {disclaimer}
      {content}
    </div>
  );

  if (tab === "permissionSets") {
    return shell(
      <MetadataListExplorer<PublicPermissionSetMetadata>
        snapshotKind="security_metadata"
        bannerTitle="Permission sets"
        entityLabel="Permission sets"
        queryKey="permission-sets"
        columns={[
          { id: "api", header: "API name", cell: (row) => row.apiName },
          { id: "label", header: "Label", cell: (row) => row.label ?? "—" },
          { id: "type", header: "Type", cell: (row) => row.permissionSetType ?? "—" },
        ]}
        getRowId={(row) => row.id}
        fetchPage={async (input) => {
          const result = await fetchSecurityPermissionSets({
            workspaceId: input.workspaceId,
            snapshotId: input.snapshotId,
            salesforceConnectionId: input.salesforceConnectionId,
            apiName: input.search || undefined,
            page: input.page,
            limit: input.limit,
          });
          return {
            rows: result.permissionSets,
            total: result.pagination.total,
            totalPages: result.pagination.totalPages,
          };
        }}
        renderDetail={(row) =>
          !row ? (
            <p className="text-muted-foreground">Select a permission set.</p>
          ) : (
            <KeyValueList
              entries={[
                { label: "API name", value: row.apiName },
                { label: "Label", value: row.label },
                { label: "License", value: row.userLicense },
                { label: "Snapshot", value: row.snapshotId },
              ]}
            />
          )
        }
      />,
    );
  }

  if (tab === "objectPermissions") {
    return shell(
      <MetadataListExplorer<PublicObjectPermissionMetadata>
        snapshotKind="security_metadata"
        bannerTitle="Object permissions"
        entityLabel="Object permissions"
        queryKey="object-permissions"
        columns={[
          { id: "object", header: "Object", cell: (row) => row.objectApiName },
          { id: "parent", header: "Parent", cell: (row) => row.parentKind },
          { id: "read", header: "Read", cell: (row) => (row.canRead ? "Yes" : "No") },
          { id: "edit", header: "Edit", cell: (row) => (row.canEdit ? "Yes" : "No") },
        ]}
        getRowId={(row) => row.id}
        fetchPage={async (input) => {
          const result = await fetchSecurityObjectPermissions({
            workspaceId: input.workspaceId,
            snapshotId: input.snapshotId,
            salesforceConnectionId: input.salesforceConnectionId,
            objectApiName: input.search || undefined,
            page: input.page,
            limit: input.limit,
          });
          return {
            rows: result.objectPermissions,
            total: result.pagination.total,
            totalPages: result.pagination.totalPages,
          };
        }}
        renderDetail={(row) =>
          !row ? (
            <p className="text-muted-foreground">Select a row.</p>
          ) : (
            <KeyValueList
              entries={[
                { label: "Object", value: row.objectApiName },
                { label: "Parent kind", value: row.parentKind },
                { label: "Read", value: row.canRead },
                { label: "Create", value: row.canCreate },
                { label: "Edit", value: row.canEdit },
                { label: "Delete", value: row.canDelete },
                { label: "View all", value: row.canViewAllRecords },
                { label: "Modify all", value: row.canModifyAllRecords },
              ]}
            />
          )
        }
      />,
    );
  }

  if (tab === "fieldPermissions") {
    return shell(
      <MetadataListExplorer<PublicFieldPermissionMetadata>
        snapshotKind="security_metadata"
        bannerTitle="Field-level security"
        entityLabel="Field permissions"
        queryKey="field-permissions"
        columns={[
          { id: "object", header: "Object", cell: (row) => row.objectApiName },
          { id: "field", header: "Field", cell: (row) => row.fieldApiName },
          { id: "read", header: "Read", cell: (row) => (row.readable ? "Yes" : "No") },
          { id: "edit", header: "Edit", cell: (row) => (row.editable ? "Yes" : "No") },
        ]}
        getRowId={(row) => row.id}
        fetchPage={async (input) => {
          const result = await fetchSecurityFieldPermissions({
            workspaceId: input.workspaceId,
            snapshotId: input.snapshotId,
            salesforceConnectionId: input.salesforceConnectionId,
            objectApiName: input.search || undefined,
            page: input.page,
            limit: input.limit,
          });
          return {
            rows: result.fieldPermissions,
            total: result.pagination.total,
            totalPages: result.pagination.totalPages,
          };
        }}
        renderDetail={(row) =>
          !row ? (
            <p className="text-muted-foreground">Select a field permission.</p>
          ) : (
            <KeyValueList
              entries={[
                { label: "Object", value: row.objectApiName },
                { label: "Field", value: row.fieldApiName },
                { label: "Readable", value: row.readable },
                { label: "Editable", value: row.editable },
                { label: "Parent", value: row.parentKind },
              ]}
            />
          )
        }
      />,
    );
  }

  if (tab === "systemPermissions") {
    return shell(
      <MetadataListExplorer<PublicSystemPermissionMetadata>
        snapshotKind="security_metadata"
        bannerTitle="System permissions"
        entityLabel="System permissions"
        queryKey="system-permissions"
        columns={[
          { id: "permission", header: "Permission", cell: (row) => row.permissionApiName },
          { id: "parent", header: "Parent", cell: (row) => row.parentKind },
          { id: "enabled", header: "Enabled", cell: (row) => (row.enabled ? "Yes" : "No") },
        ]}
        getRowId={(row) => row.id}
        fetchPage={async (input) => {
          const result = await fetchSecuritySystemPermissions({
            workspaceId: input.workspaceId,
            snapshotId: input.snapshotId,
            salesforceConnectionId: input.salesforceConnectionId,
            permissionApiName: input.search || undefined,
            page: input.page,
            limit: input.limit,
          });
          return {
            rows: result.systemPermissions,
            total: result.pagination.total,
            totalPages: result.pagination.totalPages,
          };
        }}
        renderDetail={(row) =>
          !row ? (
            <p className="text-muted-foreground">Select a system permission.</p>
          ) : (
            <KeyValueList
              entries={[
                { label: "Permission", value: row.permissionApiName },
                { label: "Enabled", value: row.enabled },
                { label: "Parent", value: row.parentKind },
              ]}
            />
          )
        }
      />,
    );
  }

  if (tab === "apexAccess" || tab === "visualforceAccess") {
    const componentType = tab === "apexAccess" ? "apex_class" : "visualforce_page";
    const title = tab === "apexAccess" ? "Apex class access" : "Visualforce access";
    return shell(
      <MetadataListExplorer<PublicComponentAccessMetadata>
        snapshotKind="security_metadata"
        bannerTitle={title}
        entityLabel={title}
        queryKey={componentType}
        columns={[
          { id: "name", header: "Component", cell: (row) => row.componentApiName ?? "—" },
          { id: "type", header: "Type", cell: (row) => row.componentType },
          { id: "parent", header: "Parent", cell: (row) => row.parentKind },
        ]}
        getRowId={(row) => row.id}
        fetchPage={async (input) => {
          const result = await fetchSecurityComponentAccess({
            workspaceId: input.workspaceId,
            snapshotId: input.snapshotId,
            salesforceConnectionId: input.salesforceConnectionId,
            componentType,
            page: input.page,
            limit: input.limit,
          });
          const rows = input.search
            ? result.componentAccess.filter((row) =>
                row.componentApiName?.toLowerCase().includes(input.search.toLowerCase()),
              )
            : result.componentAccess;
          return {
            rows,
            total: result.pagination.total,
            totalPages: result.pagination.totalPages,
          };
        }}
        renderDetail={(row) =>
          !row ? (
            <p className="text-muted-foreground">Select a component access row.</p>
          ) : (
            <KeyValueList
              entries={[
                { label: "Component", value: row.componentApiName },
                { label: "Type", value: row.componentType },
                { label: "Namespace", value: row.namespacePrefix },
                { label: "Parent", value: row.parentKind },
              ]}
            />
          )
        }
      />,
    );
  }

  if (tab === "tabVisibility") {
    return shell(
      <MetadataListExplorer<TabVisibilityRow>
        snapshotKind="security_metadata"
        bannerTitle="Tab visibility"
        entityLabel="Tab visibility rules"
        queryKey="tab-visibility"
        columns={[
          { id: "profile", header: "Profile", cell: (row) => row.profileName },
          { id: "tab", header: "Tab", cell: (row) => row.tab },
          { id: "visibility", header: "Visibility", cell: (row) => row.visibility },
        ]}
        getRowId={(row) => row.id}
        fetchPage={async (input) => {
          const result = await fetchSecurityProfiles({
            workspaceId: input.workspaceId,
            snapshotId: input.snapshotId,
            salesforceConnectionId: input.salesforceConnectionId,
            page: input.page,
            limit: Math.min(input.limit, 15),
          });
          const rows: TabVisibilityRow[] = [];
          for (const profile of result.profiles) {
            for (const entry of profile.tabVisibilities ?? []) {
              if (
                input.search &&
                !entry.tab.toLowerCase().includes(input.search.toLowerCase()) &&
                !profile.name.toLowerCase().includes(input.search.toLowerCase())
              ) {
                continue;
              }
              rows.push({
                id: `${profile.id}-${entry.tab}`,
                profileName: profile.name,
                tab: entry.tab,
                visibility: entry.visibility,
              });
            }
          }
          return {
            rows,
            total: result.pagination.total,
            totalPages: result.pagination.totalPages,
          };
        }}
        renderDetail={(row) =>
          !row ? (
            <p className="text-muted-foreground">Select a tab visibility rule.</p>
          ) : (
            <KeyValueList
              entries={[
                { label: "Profile", value: row.profileName },
                { label: "Tab", value: row.tab },
                { label: "Visibility", value: row.visibility },
              ]}
            />
          )
        }
      />,
    );
  }

  if (tab === "applicationVisibility") {
    return shell(
      <MetadataListExplorer<ApplicationVisibilityRow>
        snapshotKind="security_metadata"
        bannerTitle="Application visibility"
        entityLabel="Application visibility rules"
        queryKey="application-visibility"
        columns={[
          { id: "profile", header: "Profile", cell: (row) => row.profileName },
          { id: "app", header: "Application", cell: (row) => row.application },
          { id: "visible", header: "Visible", cell: (row) => (row.visible ? "Yes" : "No") },
          { id: "default", header: "Default", cell: (row) => (row.default ? "Yes" : "No") },
        ]}
        getRowId={(row) => row.id}
        fetchPage={async (input) => {
          const result = await fetchSecurityProfiles({
            workspaceId: input.workspaceId,
            snapshotId: input.snapshotId,
            salesforceConnectionId: input.salesforceConnectionId,
            page: input.page,
            limit: Math.min(input.limit, 15),
          });
          const rows: ApplicationVisibilityRow[] = [];
          for (const profile of result.profiles) {
            for (const entry of profile.applicationVisibilities ?? []) {
              if (
                input.search &&
                !entry.application.toLowerCase().includes(input.search.toLowerCase()) &&
                !profile.name.toLowerCase().includes(input.search.toLowerCase())
              ) {
                continue;
              }
              rows.push({
                id: `${profile.id}-${entry.application}`,
                profileName: profile.name,
                application: entry.application,
                visible: entry.visible,
                default: entry.default,
              });
            }
          }
          return {
            rows,
            total: result.pagination.total,
            totalPages: result.pagination.totalPages,
          };
        }}
        renderDetail={(row) =>
          !row ? (
            <p className="text-muted-foreground">Select an application visibility rule.</p>
          ) : (
            <KeyValueList
              entries={[
                { label: "Profile", value: row.profileName },
                { label: "Application", value: row.application },
                { label: "Visible", value: row.visible },
                { label: "Default", value: row.default },
              ]}
            />
          )
        }
      />,
    );
  }

  return shell(
    <MetadataListExplorer<PublicProfileMetadata>
      snapshotKind="security_metadata"
      bannerTitle="Profiles"
      entityLabel="Profiles"
      queryKey="profiles"
      columns={[
        { id: "name", header: "Name", cell: (row) => row.name },
        { id: "label", header: "Label", cell: (row) => row.label ?? "—" },
        { id: "license", header: "License", cell: (row) => row.userLicense ?? "—" },
        {
          id: "tabs",
          header: "Tab rules",
          cell: (row) => row.tabVisibilities?.length ?? 0,
        },
      ]}
      getRowId={(row) => row.id}
      fetchPage={async (input) => {
        const result = await fetchSecurityProfiles({
          workspaceId: input.workspaceId,
          snapshotId: input.snapshotId,
          salesforceConnectionId: input.salesforceConnectionId,
          apiName: input.search || undefined,
          page: input.page,
          limit: input.limit,
        });
        return {
          rows: result.profiles,
          total: result.pagination.total,
          totalPages: result.pagination.totalPages,
        };
      }}
      renderDetail={(row) =>
        !row ? (
          <p className="text-muted-foreground">Select a profile.</p>
        ) : (
          <div className="space-y-4">
            <KeyValueList
              entries={[
                { label: "Name", value: row.name },
                { label: "User license", value: row.userLicense },
                {
                  label: "Enabled Apex classes",
                  value: row.apexClassAccesses
                    ?.filter((entry) => entry.enabled)
                    .map((entry) => entry.apexClass)
                    .join(", "),
                },
                {
                  label: "Enabled Visualforce pages",
                  value: row.pageAccesses
                    ?.filter((entry) => entry.enabled)
                    .map((entry) => entry.apexPage)
                    .join(", "),
                },
                { label: "Snapshot", value: row.snapshotId },
              ]}
            />
            {row.tabVisibilities?.length ? (
              <XmlPreview
                xml={row.tabVisibilities
                  .map((entry) => `${entry.tab}: ${entry.visibility}`)
                  .join("\n")}
              />
            ) : null}
          </div>
        )
      }
    />,
  );
}