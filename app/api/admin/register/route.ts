import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import AdminUser from "@/models/user";

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { name, email, role, password } = body ?? {};
        if (!name || !email || !role || !password) {
            return NextResponse.json(
                { error: "Name, email, role and password are required" },
                { status: 400 }
            );
        }
        await dbConnect();
        await new AdminUser({ name, email, role, password }).save();
        return NextResponse.json({ message: "Registered Successfully" }, { status: 201 });
    } catch (err) {
        console.error(err);
        return NextResponse.json(
            { error: (err as Error).message },
            { status: 500 }
        );
    }
}

export async function GET(_req: Request) {
    await dbConnect();
    try {
        const users = await AdminUser.find();
        return NextResponse.json({ users }, { status: 200 });
    } catch (err) {
        console.error(err);
        return NextResponse.json({ err: (err as Error).message }, { status: 500 });
    }
}