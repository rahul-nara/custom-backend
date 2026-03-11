import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Post from "@/models/post";
import { toast } from "react-hot-toast";

export async function GET(request: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get("status");
    const query = statusFilter && ["draft", "scheduled", "published"].includes(statusFilter)
      ? { status: statusFilter }
      : {};
    const posts = await Post.find(query)
      .populate("categories", "name slug")
      .populate("tags", "name slug")
      .populate("author", "name email")
      .lean()
      .sort({ sticky: -1, updatedAt: -1 });
    return NextResponse.json({ posts }, { status: 200 });
  } catch (err) {
    toast.error((err as Error).message ?? "Failed to get posts");
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await dbConnect();
    const body = await request.json();
    const { title, content, excerpt, status, featuredImage, categories, tags, author, sticky, scheduledAt, customFields } = body ?? {};
    if (!title || !featuredImage) {
      return NextResponse.json(
        { error: "Title and featured image are required" },
        { status: 400 }
      );
    }
    const scheduledDate = scheduledAt ? new Date(scheduledAt) : null;
    if (scheduledDate && (isNaN(scheduledDate.getTime()) || scheduledDate.getTime() <= Date.now())) {
      return NextResponse.json(
        { error: "Scheduled date must be a valid future date and time" },
        { status: 400 }
      );
    }
    const resolvedStatus =
      status === "published" ? "published"
      : scheduledDate ? "scheduled"
      : "draft";
    const post = await Post.create({
      title: title.trim(),
      content: content?.trim() ?? "",
      excerpt: excerpt?.trim() ?? "",
      status: resolvedStatus,
      featuredImage,
      categories: Array.isArray(categories) ? categories : [],
      tags: Array.isArray(tags) ? tags : [],
      author: author || undefined,
      sticky: Boolean(sticky),
      scheduledAt: resolvedStatus === "scheduled" ? scheduledDate : null,
      customFields: customFields && typeof customFields === "object" && !Array.isArray(customFields) ? customFields : {},
    });
    const populated = await Post.findById(post._id)
      .populate("categories", "name slug")
      .populate("tags", "name slug")
      .populate("author", "name email")
      .lean();
    return NextResponse.json({ post: populated ?? post }, { status: 201 });
  } catch (err) {
    toast.error((err as Error).message ?? "Failed to create post");
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
