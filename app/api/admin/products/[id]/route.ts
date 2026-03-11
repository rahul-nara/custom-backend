import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Product from "@/models/product";
import Revision from "@/models/revision";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;
    const product = await Product.findById(id)
      .populate("productCategories", "name slug featuredImage")
      .populate("productTags", "name slug featuredImage")
      .populate("author", "name email")
      .lean();
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ product }, { status: 200 });
  } catch (err) {
    console.error(err);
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
    const { title, content, excerpt, status, featuredImage, productCategories, productTags, author, sticky, scheduledAt, customFields } = body ?? {};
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
    const current = await Product.findById(id).lean();
    if (current) {
      await Revision.create({
        refType: "Product",
        refId: id,
        snapshot: {
          title: current.title,
          content: current.content,
          excerpt: current.excerpt,
          status: current.status,
          featuredImage: current.featuredImage,
          productCategories: current.productCategories,
          productTags: current.productTags,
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
      productCategories: Array.isArray(productCategories) ? productCategories : [],
      productTags: Array.isArray(productTags) ? productTags : [],
      sticky: Boolean(sticky),
      scheduledAt: resolvedStatus === "scheduled" ? scheduledDate : null,
      customFields: customFields && typeof customFields === "object" && !Array.isArray(customFields) ? customFields : {},
    };
    if (author !== undefined) {
      update.author = author || null;
    }
    const product = await Product.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    })
      .populate("productCategories", "name slug")
      .populate("productTags", "name slug")
      .populate("author", "name email")
      .lean();
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ product }, { status: 200 });
  } catch (err) {
    console.error(err);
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
    const product = await Product.findByIdAndUpdate(
      id,
      update,
      { new: true, runValidators: true }
    )
      .populate("productCategories", "name slug")
      .populate("productTags", "name slug")
      .populate("author", "name email")
      .lean();
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ product }, { status: 200 });
  } catch (err) {
    console.error(err);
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
    const product = await Product.findByIdAndDelete(id);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ message: "Product deleted successfully" }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
