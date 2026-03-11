"use client";

import AdminSidebar from "./components/common/sideBar";
import { useAdminTab } from "./context/AdminTabContext";
import { AdminTabContent } from "./components/tabs";

function AdminContent() {
  const { activeTabId } = useAdminTab();
  return (
    <section className="flex-1 min-h-0 overflow-y-auto flex flex-col">
      <AdminTabContent activeTabId={activeTabId} />
    </section>
  );
}

export default function AdminDashboard() {
  return (
    <div className="flex flex-1 min-h-0 overflow-hidden w-full">
      <AdminSidebar />
      <AdminContent />
    </div>
  );
}