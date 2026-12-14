"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

type AppContextState = {
  workspaceId: string | null;
  salesforceConnectionId: string | null;
  sidebarCollapsed: boolean;
  chatRecentsOpen: boolean;
  setWorkspaceId: (workspaceId: string | null) => void;
  setSalesforceConnectionId: (connectionId: string | null) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setChatRecentsOpen: (open: boolean) => void;
  toggleChatRecents: () => void;
};

export const useAppContextStore = create<AppContextState>()(
  persist(
    (set) => ({
      workspaceId: null,
      salesforceConnectionId: null,
      sidebarCollapsed: false,
      chatRecentsOpen: true,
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
      setChatRecentsOpen: (chatRecentsOpen) => set({ chatRecentsOpen }),
      toggleChatRecents: () =>
        set((state) => ({ chatRecentsOpen: !state.chatRecentsOpen })),
    }),
    {
      name: "highrev-app-context",
      partialize: (state) => ({
        workspaceId: state.workspaceId,
        salesforceConnectionId: state.salesforceConnectionId,
        sidebarCollapsed: state.sidebarCollapsed,
        chatRecentsOpen: state.chatRecentsOpen,
      }),
    },
  ),
);