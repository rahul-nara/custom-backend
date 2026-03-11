import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Page from "@/models/page";

export async function GET() {
  try {
    await dbConnect();
    const pages = await Page.find({ status: "published" })
      .select("title slug updatedAt")
      .lean()
      .sort({ updatedAt: -1 });
    return NextResponse.json({ pages }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
