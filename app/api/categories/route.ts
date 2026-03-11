import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Category from "@/models/category";

export async function GET() {
  try {
    await dbConnect();
    const categories = await Category.find().lean().sort({ name: 1 });
    return NextResponse.json({ categories }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
