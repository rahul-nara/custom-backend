import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Tag from "@/models/tag";
import { toast } from "react-hot-toast";

export async function GET() {
  try {
    await dbConnect();
    const tags = await Tag.find().lean().sort({ createdAt: -1 });
    return NextResponse.json({ tags }, { status: 200 });
  } catch (err) {
    toast.error((err as Error).message ?? "Failed to get tags");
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
    const { name, featuredImage, description } = body ?? {};
    if (!name || !featuredImage) {
      return NextResponse.json(
        { error: "Name and featured image are required" },
        { status: 400 }
      );
    }
    const tag = await Tag.create({
      name: name.trim(),
      featuredImage,
      description: description?.trim() ?? "",
    });
    return NextResponse.json({ tag }, { status: 201 });
  } catch (err) {
    toast.error((err as Error).message ?? "Failed to create tag");
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
