import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Post from "@/models/post";
import Revision from "@/models/revision";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;
    const post = await Post.findById(id)
      .populate("categories", "name slug featuredImage")
      .populate("tags", "name slug featuredImage")
      .populate("author", "name email")
      .lean();
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }
    return NextResponse.json({ post }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;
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
    const current = await Post.findById(id).lean();
    if (current) {
      await Revision.create({
        refType: "Post",
        refId: id,
        snapshot: {
          title: current.title,
          content: current.content,
          excerpt: current.excerpt,
          status: current.status,
          featuredImage: current.featuredImage,
          categories: current.categories,
          tags: current.tags,
          author: current.author,
          sticky: current.sticky,
          scheduledAt: current.scheduledAt,
          customFields: current.customFields,
        },
      });
    }
    const update: Record<string, unknown> = {
      title: title.trim(),
      content: content?.trim() ?? "",
      excerpt: excerpt?.trim() ?? "",
      status: resolvedStatus,
      featuredImage,
      categories: Array.isArray(categories) ? categories : [],
      tags: Array.isArray(tags) ? tags : [],
      sticky: Boolean(sticky),
      scheduledAt: resolvedStatus === "scheduled" ? scheduledDate : null,
      customFields: customFields && typeof customFields === "object" && !Array.isArray(customFields) ? customFields : {},
    };
    if (author !== undefined) {
      update.author = author || null;
    }
    const post = await Post.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    })
      .populate("categories", "name slug")
      .populate("tags", "name slug")
      .populate("author", "name email")
      .lean();
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }
    return NextResponse.json({ post }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;
    const body = await request.json();
    const { status, sticky, scheduledAt, author } = body ?? {};
    const update: Record<string, unknown> = {};
    if (status && ["draft", "scheduled", "published"].includes(status)) update.status = status;
    if (typeof sticky === "boolean") update.sticky = sticky;
    if (author !== undefined) update.author = author || null;
    if (scheduledAt !== undefined) {
      const d = new Date(scheduledAt);
      if (isNaN(d.getTime())) {
        return NextResponse.json(
          { error: "scheduledAt must be a valid ISO date string" },
          { status: 400 }
        );
      }
      update.scheduledAt = d;
    }
    if (Object.keys(update).length === 0) {
      return NextResponse.json(
        { error: "Provide status (draft/scheduled/published), sticky (boolean), scheduledAt (ISO date), or author (userId)" },
        { status: 400 }
      );
    }
    const post = await Post.findByIdAndUpdate(
      id,
      update,
      { new: true, runValidators: true }
    )
      .populate("categories", "name slug")
      .populate("tags", "name slug")
      .populate("author", "name email")
      .lean();
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }
    return NextResponse.json({ post }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;
    const post = await Post.findByIdAndDelete(id);
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }
    return NextResponse.json({ message: "Post deleted successfully" }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
