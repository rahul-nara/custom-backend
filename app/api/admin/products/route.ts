import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Product from "@/models/product";

export async function GET(request: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get("status");
    const query = statusFilter && ["draft", "scheduled", "published"].includes(statusFilter)
      ? { status: statusFilter }
      : {};
    const products = await Product.find(query)
      .populate("productCategories", "name slug")
      .populate("productTags", "name slug")
      .populate("author", "name email")
      .lean()
      .sort({ sticky: -1, updatedAt: -1 });
    return NextResponse.json({ products }, { status: 200 });
  } catch (err) {
    console.error(err);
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
    const product = await Product.create({
      title: title.trim(),
      content: content?.trim() ?? "",
      excerpt: excerpt?.trim() ?? "",
      status: resolvedStatus,
      featuredImage,
      productCategories: Array.isArray(productCategories) ? productCategories : [],
      productTags: Array.isArray(productTags) ? productTags : [],
      author: author || undefined,
      sticky: Boolean(sticky),
      scheduledAt: resolvedStatus === "scheduled" ? scheduledDate : null,
      customFields: customFields && typeof customFields === "object" && !Array.isArray(customFields) ? customFields : {},
    });
    const populated = await Product.findById(product._id)
      .populate("productCategories", "name slug")
      .populate("productTags", "name slug")
      .populate("author", "name email")
      .lean();
    return NextResponse.json({ product: populated ?? product }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
