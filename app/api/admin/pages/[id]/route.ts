import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Page from "@/models/page";
import Revision from "@/models/revision";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;
    const page = await Page.findById(id).lean();
    if (!page) {
      return NextResponse.json({ error: "Page not found" }, { status: 404 });
    }
    return NextResponse.json({ page }, { status: 200 });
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
    const { title, content, excerpt, status, featuredImage, customFields } = body ?? {};
    if (!title || !featuredImage) {
      return NextResponse.json(
        { error: "Title and featured image are required" },
        { status: 400 }
      );
    }
    const current = await Page.findById(id).lean();
    if (current) {
      await Revision.create({
        refType: "Page",
        refId: id,
        snapshot: {
          title: current.title,
          content: current.content,
          excerpt: current.excerpt,
          status: current.status,
          featuredImage: current.featuredImage,
          customFields: current.customFields,
        },
      });
    }
    const page = await Page.findByIdAndUpdate(
      id,
      {
        title: title.trim(),
        content: content?.trim() ?? "",
        excerpt: excerpt?.trim() ?? "",
        status: status === "published" ? "published" : "draft",
        featuredImage,
        customFields: customFields && typeof customFields === "object" && !Array.isArray(customFields) ? customFields : {},
      },
      { new: true, runValidators: true }
    ).lean();
    if (!page) {
      return NextResponse.json({ error: "Page not found" }, { status: 404 });
    }
    return NextResponse.json({ page }, { status: 200 });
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
    const { status } = body ?? {};
    if (!status || !["draft", "published"].includes(status)) {
      return NextResponse.json(
        { error: "Valid status (draft or published) is required" },
        { status: 400 }
      );
    }
    const page = await Page.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    ).lean();
    if (!page) {
      return NextResponse.json({ error: "Page not found" }, { status: 404 });
    }
    return NextResponse.json({ page }, { status: 200 });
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
    const page = await Page.findByIdAndDelete(id);
    if (!page) {
      return NextResponse.json({ error: "Page not found" }, { status: 404 });
    }
    return NextResponse.json(
      { message: "Page deleted successfully" },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
