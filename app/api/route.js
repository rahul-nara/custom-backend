import dbConnect from "@/utils/dbConnect";
import AdminUser from "@/models/user";
import bcrypt from "bcrypt";
import { NextResponse } from "next/server";


export async function GET(req) {
    try {
        await dbConnect();
        return NextResponse.json({ message: "API is working" }, { status: 200 });
    } catch (error) {
        return NextResponse.json(
            { error: "Error connecting to API", message: error?.message },
            { status: 500 }
        );
    }
}

export async function POST(req) {
    try {
        await dbConnect();
        const { email, password } = await req.json();
        const user = await AdminUser.findOne({ email });
        if (!user) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }
        const isPasswordCorrect = await bcrypt.compare(password, user.password);
        if (!isPasswordCorrect) {
            return NextResponse.json({ error: "Invalid password" }, { status: 401 });
        }
        return NextResponse.json({ message: "Login successful" }, { status: 200 });
    } catch (error) {
        return NextResponse.json(
            { error: "Something went wrong", message: error?.message },
            { status: 500 }
        );
    }
}