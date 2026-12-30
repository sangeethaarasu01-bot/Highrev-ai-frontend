"use client";

import { create } from "zustand";

export type ToastVariant = "success" | "error";

export type ToastMessage = {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
};

type ToastState = {
  toasts: ToastMessage[];
  showToast: (input: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;
};

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  showToast: (input) => {
    const id = crypto.randomUUID();
    set((state) => ({
      toasts: [...state.toasts, { ...input, id }],
    }));
    window.setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((toast) => toast.id !== id),
      }));
    }, 4_000);
  },
  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    })),
}));

export function useToast() {
  const showToast = useToastStore((state) => state.showToast);
  return { showToast };
}
