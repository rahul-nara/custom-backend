import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import AdminUser from "@/models/user";
import { toast } from "react-hot-toast";

export async function PUT(request: Request) {
  try {
    await dbConnect();
    const body = await request.json();
    const { userId, name, email, role, image, description, newPassword, confirmPassword } = body ?? {};

    if (!userId || !name || !email || !role) {
      return NextResponse.json(
        { error: "User ID, name, email and role are required" },
        { status: 400 }
      );
    }

    const user = await AdminUser.findById(userId);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    user.name = name;
    user.email = email.toLowerCase().trim();
    user.role = role;
    if (image !== undefined) user.image = image ?? "";
    if (description !== undefined) user.description = description ?? "";

    if (newPassword && confirmPassword) {
      if (newPassword !== confirmPassword) {
        return NextResponse.json(
          { error: "New password and confirm password do not match" },
          { status: 400 }
        );
      }
      user.password = newPassword;
    }

    await user.save();
    return NextResponse.json(
      { message: "Profile updated successfully" },
      { status: 200 }
    );
  } catch (error) {
    toast.error((error as Error).message ?? "Failed to update profile");
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}
