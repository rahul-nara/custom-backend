import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Page from "@/models/page";
import { toast } from "react-hot-toast";

export async function GET(request: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get("status");
    const query =
      statusFilter && ["draft", "published"].includes(statusFilter)
        ? { status: statusFilter }
        : {};
    const pages = await Page.find(query).lean().sort({ updatedAt: -1 });
    return NextResponse.json({ pages }, { status: 200 });
  } catch (err) {
    toast.error((err as Error).message ?? "Failed to get pages");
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
    const { title, content, excerpt, status, featuredImage, customFields } = body ?? {};
    if (!title || !featuredImage) {
      return NextResponse.json(
        { error: "Title and featured image are required" },
        { status: 400 }
      );
    }
    const page = await Page.create({
      title: title.trim(),
      content: content?.trim() ?? "",
      excerpt: excerpt?.trim() ?? "",
      status: status === "published" ? "published" : "draft",
      featuredImage,
      customFields: customFields && typeof customFields === "object" && !Array.isArray(customFields) ? customFields : {},
    });
    return NextResponse.json({ page }, { status: 201 });
  } catch (err) {
    toast.error((err as Error).message ?? "Failed to create page");
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
