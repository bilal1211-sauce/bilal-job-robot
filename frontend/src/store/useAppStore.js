/**
 * useAppStore.js — Global Zustand state store
 *
 * Lightweight alternative to Redux.
 * Manages: auth state, dark mode, notifications
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useAppStore = create(
  persist(
    (set, get) => ({
      // ── Auth ───────────────────────────────────────────────
      user:         null,
      accessToken:  null,
      refreshToken: null,

      setAuth: ({ user, accessToken, refreshToken }) =>
        set({ user, accessToken, refreshToken }),

      clearAuth: () =>
        set({ user: null, accessToken: null, refreshToken: null }),

      isAuthenticated: () => !!get().accessToken,

      // ── Dark Mode ─────────────────────────────────────────
      darkMode: true,
      toggleDarkMode: () =>
        set((s) => {
          const next = !s.darkMode;
          // Apply class to <html> element for CSS variable switching
          document.documentElement.classList.toggle('light', !next);
          return { darkMode: next };
        }),

      // ── Notification Badge Count ──────────────────────────
      unreadCount: 0,
      setUnreadCount: (count) => set({ unreadCount: count }),
    }),
    {
      name: 'bilal-job-robot-store',
      // Only persist auth + darkMode — not transient UI state
      partialize: (s) => ({
        user:         s.user,
        accessToken:  s.accessToken,
        refreshToken: s.refreshToken,
        darkMode:     s.darkMode,
      }),
    }
  )
);

export default useAppStore;
