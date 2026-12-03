"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

type AppContextState = {
  workspaceId: string | null;
  salesforceConnectionId: string | null;
  sidebarCollapsed: boolean;
  setWorkspaceId: (workspaceId: string | null) => void;
  setSalesforceConnectionId: (connectionId: string | null) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
};

export const useAppContextStore = create<AppContextState>()(
  persist(
    (set) => ({
      workspaceId: null,
      salesforceConnectionId: null,
      sidebarCollapsed: false,
      setWorkspaceId: (workspaceId) =>
        set((state) => ({
          workspaceId,
          salesforceConnectionId:
            state.workspaceId === workspaceId ? state.salesforceConnectionId : null,
        })),
      setSalesforceConnectionId: (salesforceConnectionId) =>
        set({ salesforceConnectionId }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
    }),
    {
      name: "highrev-app-context",
      partialize: (state) => ({
        workspaceId: state.workspaceId,
        salesforceConnectionId: state.salesforceConnectionId,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    },
  ),
);