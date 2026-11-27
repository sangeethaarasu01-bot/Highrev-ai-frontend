import { describe, expect, it } from "vitest";
import type { PublicFieldMetadata, PublicObjectMetadata } from "@/lib/api/types";
import {
  collectFieldDataTypes,
  filterFieldsByDataType,
  filterFieldsBySearch,
  filterObjectsByLabelOrApiName,
  resolveServerApiNameFilter,
  sortFields,
} from "@/lib/object-explorer-utils";

const sampleObjects: PublicObjectMetadata[] = [
  {
    id: "1",
    workspaceId: "w1",
    salesforceConnectionId: "c1",
    extractionJobId: "j1",
    snapshotId: "s1",
    apiName: "Account",
    label: "Account",
    pluralLabel: "Accounts",
    custom: false,
    queryable: true,
    searchable: true,
    createable: true,
    updateable: true,
    deletable: true,
    retrieveable: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "2",
    workspaceId: "w1",
    salesforceConnectionId: "c1",
    extractionJobId: "j1",
    snapshotId: "s1",
    apiName: "Invoice__c",
    label: "Invoice",
    pluralLabel: "Invoices",
    custom: true,
    queryable: true,
    searchable: false,
    createable: true,
    updateable: true,
    deletable: true,
    retrieveable: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

const sampleFields: PublicFieldMetadata[] = [
  {
    id: "f1",
    workspaceId: "w1",
    salesforceConnectionId: "c1",
    extractionJobId: "j1",
    snapshotId: "s1",
    objectApiName: "Account",
    apiName: "Name",
    label: "Account Name",
    dataType: "string",
    required: true,
    nullable: false,
    unique: false,
    externalId: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "f2",
    workspaceId: "w1",
    salesforceConnectionId: "c1",
    extractionJobId: "j1",
    snapshotId: "s1",
    objectApiName: "Account",
    apiName: "Industry",
    label: "Industry",
    dataType: "picklist",
    required: false,
    nullable: true,
    unique: false,
    externalId: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

describe("object explorer utils", () => {
  it("resolves exact API name search tokens", () => {
    expect(resolveServerApiNameFilter("Account")).toBe("Account");
    expect(resolveServerApiNameFilter("Invoice__c")).toBe("Invoice__c");
    expect(resolveServerApiNameFilter("contains space")).toBeUndefined();
  });

  it("filters objects by label on the current page", () => {
    const filtered = filterObjectsByLabelOrApiName(sampleObjects, "invoice");
    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.apiName).toBe("Invoice__c");
  });

  it("filters and sorts fields", () => {
    const filtered = filterFieldsBySearch(sampleFields, "industry");
    expect(filtered).toHaveLength(1);

    const byType = filterFieldsByDataType(sampleFields, "picklist");
    expect(byType).toHaveLength(1);
    expect(collectFieldDataTypes(sampleFields)).toEqual(["picklist", "string"]);

    const sorted = sortFields(sampleFields, "apiName", "desc");
    expect(sorted[0]?.apiName).toBe("Name");
  });
});