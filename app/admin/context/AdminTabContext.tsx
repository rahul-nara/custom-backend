"use client";

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

export type TabId =
  | "dashboard"
  | "all-posts"
  | "categories"
  | "tags"
  | "all-products"
  | "product-categories"
  | "product-tags"
  | "all-pages"
  | "menus"
  | "comments"
  | "affiliate"
  | "logs"
  | "reports"
  | "notifications"
  | "general"
  | "user-profile"
  | "users"
  | "logout";

type AdminTabContextValue = {
  activeTabId: TabId;
  setActiveTabId: (id: TabId) => void;
};

const AdminTabContext = createContext<AdminTabContextValue | null>(null);

export function AdminTabProvider({ children }: { children: ReactNode }) {
  const [activeTabId, setActiveTabIdState] = useState<TabId>("dashboard");
  const setActiveTabId = useCallback((id: TabId) => setActiveTabIdState(id), []);
  return (
    <AdminTabContext.Provider value={{ activeTabId, setActiveTabId }}>
      {children}
    </AdminTabContext.Provider>
  );
}

export function useAdminTab() {
  const ctx = useContext(AdminTabContext);
  if (!ctx) throw new Error("useAdminTab must be used within AdminTabProvider");
  return ctx;
}
