import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import AdminUser from "@/models/user";
import { toast } from "react-hot-toast";

export async function GET() {
    try {
        await dbConnect();
        const users = await AdminUser.find()
            .select("-password")
            .lean()
            .sort({ createdAt: -1 });
        return NextResponse.json({ users }, { status: 200 });
    } catch (err) {
        toast.error((err as Error).message ?? "Failed to get users");
        return NextResponse.json(
            { error: (err as Error).message },
            { status: 500 }
        );
    }
}

export async function DELETE(request: Request) {
    try {
        await dbConnect();
        const { searchParams } = new URL(request.url);
        const userId = searchParams.get("userId");
        if (!userId) {
            return NextResponse.json(
                { error: "User ID is required" },
                { status: 400 }
            );
        }
        const deleted = await AdminUser.findByIdAndDelete(userId);
        if (!deleted) {
            return NextResponse.json(
                { error: "User not found" },
                { status: 404 }
            );
        }
        return NextResponse.json(
            { message: "User deleted successfully" },
            { status: 200 }
        );
    } catch (err) {
        toast.error((err as Error).message ?? "Failed to delete user");
        return NextResponse.json(
            { error: (err as Error).message },
            { status: 500 }
        );
    }
}
