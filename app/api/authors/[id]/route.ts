import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import AdminUser from "@/models/user";
import Post from "@/models/post";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;
    const author = await AdminUser.findById(id).select("-password").lean();
    if (!author) {
      return NextResponse.json({ error: "Author not found" }, { status: 404 });
    }
    const posts = await Post.find({ author: id, status: "published" })
      .populate("categories", "name slug")
      .populate("tags", "name slug")
      .lean()
      .sort({ updatedAt: -1 });
    return NextResponse.json({ author, posts }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
