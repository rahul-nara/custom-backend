"use client";

import { Suspense } from "react";
import { Toaster } from "react-hot-toast";
import { usePathname } from "next/navigation";
import AdminHeader from "./adminHeader";
import Loading from "@/components/common/loading";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPathName = pathname === "/admin/login" || pathname === "/admin/register";

  return (
    <div className="flex flex-1 flex-col min-h-0 overflow-hidden h-screen bg-gray-50">
      <Toaster />
      {!isPathName && <AdminHeader />}
      <Suspense fallback={<Loading />}>
        {children}
      </Suspense>
    </div>
  );
}