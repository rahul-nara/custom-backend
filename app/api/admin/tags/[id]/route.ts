import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Tag from "@/models/tag";
import { toast } from "react-hot-toast";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;
    const tag = await Tag.findById(id).lean();
    if (!tag) {
      return NextResponse.json({ error: "Tag not found" }, { status: 404 });
    }
    return NextResponse.json({ tag }, { status: 200 });
  } catch (err) {
    toast.error((err as Error).message ?? "Failed to get tag");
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
    const { name, featuredImage, description } = body ?? {};
    if (!name || !featuredImage) {
      return NextResponse.json(
        { error: "Name and featured image are required" },
        { status: 400 }
      );
    }
    const tag = await Tag.findByIdAndUpdate(
      id,
      {
        name: name.trim(),
        featuredImage,
        description: description?.trim() ?? "",
      },
      { new: true, runValidators: true }
    ).lean();
    if (!tag) {
      return NextResponse.json({ error: "Tag not found" }, { status: 404 });
    }
    return NextResponse.json({ tag }, { status: 200 });
  } catch (err) {
    toast.error((err as Error).message ?? "Failed to update tag");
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
    const tag = await Tag.findByIdAndDelete(id);
    if (!tag) {
      return NextResponse.json({ error: "Tag not found" }, { status: 404 });
    }
    return NextResponse.json({ message: "Tag deleted successfully" }, { status: 200 });
  } catch (err) {
    toast.error((err as Error).message ?? "Failed to delete tag");
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
