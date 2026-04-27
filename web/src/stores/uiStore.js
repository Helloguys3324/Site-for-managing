/**
 * stores/uiStore.js — Global UI state via Zustand.
 *
 * Manages sidebar collapse, mobile nav, modals, and any
 * transient UI state that shouldn't live in URL or server.
 */

import { create } from "zustand";

export const useUiStore = create((set, get) => ({
  // ── Sidebar ──────────────────────────────────────────────────────────
  sidebarOpen: true,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  // ── Mobile nav ───────────────────────────────────────────────────────
  mobileNavOpen: false,
  toggleMobileNav: () => set((s) => ({ mobileNavOpen: !s.mobileNavOpen })),
  closeMobileNav: () => set({ mobileNavOpen: false }),

  // ── Confirm dialog (global) ──────────────────────────────────────────
  confirmDialog: null,
  showConfirm: ({ title, message, onConfirm, variant = "danger" }) =>
    set({
      confirmDialog: { title, message, onConfirm, variant, open: true },
    }),
  closeConfirm: () => set({ confirmDialog: null }),

  // ── Toast / notification queue ───────────────────────────────────────
  // (Sonner handles this but we track the last action for undo support)
  lastAction: null,
  setLastAction: (action) => set({ lastAction: action }),

  // ── Command palette ──────────────────────────────────────────────────
  commandPaletteOpen: false,
  toggleCommandPalette: () =>
    set((s) => ({ commandPaletteOpen: !s.commandPaletteOpen })),
  closeCommandPalette: () => set({ commandPaletteOpen: false }),

  // ── Page loading bar ─────────────────────────────────────────────────
  isNavigating: false,
  setNavigating: (v) => set({ isNavigating: v }),
}));

export default useUiStore;
