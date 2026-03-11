import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import bcrypt from "bcrypt";
import AdminUser from "@/models/user";

export async function GET() {
  return Response.json({ message: "Login route working" });
}

export async function POST(req: Request) {
  try {
    let body: { email?: string; password?: string };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" },{ status: 400 });
    }
    const { email, password } = body ?? {};
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password required" },
        { status: 400 }
      );
    }
    await dbConnect();

    const user = await AdminUser.findOne({ email: email.trim().toLowerCase() }).lean();
    if (!user) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const storedPassword = user.password as string;
    const isBcryptHash = storedPassword.startsWith("$2") && storedPassword.length > 50;
    let isPasswordCorrect: boolean;

    if (isBcryptHash) {
      isPasswordCorrect = await bcrypt.compare(password, storedPassword);
    } else {
      isPasswordCorrect = password === storedPassword;
      if (isPasswordCorrect) {
        const hashed = await bcrypt.hash(password, 10);
        await AdminUser.findByIdAndUpdate(user._id, { password: hashed });
      }
    }

    if (!isPasswordCorrect) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    return NextResponse.json({ message: "Login successful" }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
