import { NextRequest, NextResponse } from "next/server";

export default function proxy(req: NextRequest, res: NextResponse) {
    const { pathname } = req.nextUrl;

    //const isAuthPage = pathname === "/admin/login" || pathname === "/admin/register";
    const isAdminRoute = pathname.startsWith("/admin");

    if (isAdminRoute) {
        return NextResponse.redirect(new URL("/admin/login", req.url));
    }
    return NextResponse.next();
}

export const config = {
    matcher: [
        // "/admin/:path*",
        //"/admin/login/:path*",
        // "/admin/register/:path*",
    ],
}