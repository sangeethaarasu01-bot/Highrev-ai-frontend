import { beforeEach, describe, expect, it } from "vitest";
import { useAppContextStore } from "@/stores/app-context-store";

describe("app context store", () => {
  beforeEach(() => {
    useAppContextStore.setState({
      workspaceId: null,
      salesforceConnectionId: null,
      sidebarCollapsed: false,
    });
  });

  it("clears Salesforce selection when workspace changes", () => {
    useAppContextStore.getState().setSalesforceConnectionId("conn-1");
    useAppContextStore.getState().setWorkspaceId("workspace-2");

    expect(useAppContextStore.getState().workspaceId).toBe("workspace-2");
    expect(useAppContextStore.getState().salesforceConnectionId).toBeNull();
  });
});