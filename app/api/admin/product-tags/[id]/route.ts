import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import ProductTag from "@/models/productTag";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;
    const tag = await ProductTag.findById(id).lean();
    if (!tag) {
      return NextResponse.json({ error: "Product tag not found" }, { status: 404 });
    }
    return NextResponse.json({ tag }, { status: 200 });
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
    const { name, featuredImage, description } = body ?? {};
    if (!name || !featuredImage) {
      return NextResponse.json(
        { error: "Name and featured image are required" },
        { status: 400 }
      );
    }
    const tag = await ProductTag.findByIdAndUpdate(
      id,
      {
        name: name.trim(),
        featuredImage,
        description: description?.trim() ?? "",
      },
      { new: true, runValidators: true }
    ).lean();
    if (!tag) {
      return NextResponse.json({ error: "Product tag not found" }, { status: 404 });
    }
    return NextResponse.json({ tag }, { status: 200 });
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
    const tag = await ProductTag.findByIdAndDelete(id);
    if (!tag) {
      return NextResponse.json({ error: "Product tag not found" }, { status: 404 });
    }
    return NextResponse.json({ message: "Product tag deleted successfully" }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
