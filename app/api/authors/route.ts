import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import AdminUser from "@/models/user";
import Post from "@/models/post";

export async function GET() {
  try {
    await dbConnect();
    const authorIds = await Post.distinct("author", { status: "published" });
    if (authorIds.length === 0) {
      return NextResponse.json({ authors: [] }, { status: 200 });
    }
    const counts = await Post.aggregate([
      { $match: { status: "published", author: { $in: authorIds } } },
      { $group: { _id: "$author", count: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(counts.map((c) => [c._id.toString(), c.count]));
    const users = await AdminUser.find({ _id: { $in: authorIds } })
      .select("-password")
      .lean();
    const authors = users.map((u) => ({
      ...u,
      postCount: countMap[(u as { _id: { toString: () => string } })._id.toString()] ?? 0,
    }));
    return NextResponse.json({ authors }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
