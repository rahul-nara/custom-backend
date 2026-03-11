import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Post from "@/models/post";

export async function GET(request: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const categorySlug = searchParams.get("category");
    const authorId = searchParams.get("author");
    const limit = Math.min(parseInt(searchParams.get("limit") ?? "12", 10) || 12, 50);
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
    const skip = (page - 1) * limit;

    const query: Record<string, unknown> = { status: "published" };
    if (categorySlug) {
      const { default: Category } = await import("@/models/category");
      const cat = await Category.findOne({ slug: categorySlug }).select("_id").lean();
      if (cat) query.categories = (cat as { _id: string })._id;
    }
    if (authorId) query.author = authorId;

    const [posts, total] = await Promise.all([
      Post.find(query)
        .populate("categories", "name slug")
        .populate("tags", "name slug")
        .populate("author", "name image")
        .lean()
        .sort({ sticky: -1, updatedAt: -1 })
        .skip(skip)
        .limit(limit),
      Post.countDocuments(query),
    ]);

    return NextResponse.json(
      { posts, total, page, limit, totalPages: Math.ceil(total / limit) },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
