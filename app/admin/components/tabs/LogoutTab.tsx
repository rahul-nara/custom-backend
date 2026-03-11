"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LogoutTab() {
  const router = useRouter();

  useEffect(() => {
    // Clear session/localStorage if needed, then redirect
    router.replace("/admin/login");
  }, [router]);

  return (
    <div className="p-4 flex items-center justify-center min-h-[200px]">
      <p className="text-gray-500">Logging out...</p>
    </div>
  );
}
