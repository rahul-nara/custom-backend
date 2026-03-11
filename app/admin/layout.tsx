"use client";

import { SessionProvider, useSession } from "next-auth/react";
import { redirect, usePathname } from "next/navigation";
import AdminLayout from "./components/common/adminLayout";
import { AdminTabProvider } from "./context/AdminTabContext";
import { QueryProvider } from "./components/providers/QueryProvider";
import Loading from "@/components/common/loading";

const publicPaths = ["/admin/login", "/admin/register"];

function AdminAuthGuard({ children }: { children: React.ReactNode }) {
    const { data: session, status } = useSession();
    const pathname = usePathname();
    const isPublic = publicPaths.some((p) => pathname?.startsWith(p));

    if (status === "loading") {
        return <Loading />;
    }
    if (!isPublic && (status === "unauthenticated" || !session)) {
        redirect("/admin/login");
        return null;
    }
    if (isPublic) {
        return <>{children}</>;
    }
    return (
        <AdminTabProvider>
            <AdminLayout>{children}</AdminLayout>
        </AdminTabProvider>
    );
}

export default function AdminRootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <SessionProvider>
            <QueryProvider>
                <AdminAuthGuard>{children}</AdminAuthGuard>
            </QueryProvider>
        </SessionProvider>
    );
}