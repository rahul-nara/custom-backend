import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Revision from "@/models/revision";

export async function GET(request: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const refType = searchParams.get("refType");
    const refId = searchParams.get("refId");
    if (!refType || !refId) {
      return NextResponse.json(
        { error: "refType and refId are required" },
        { status: 400 }
      );
    }
    if (!["Post", "Page", "Product"].includes(refType)) {
      return NextResponse.json(
        { error: "refType must be Post, Page, or Product" },
        { status: 400 }
      );
    }
    const revisions = await Revision.find({ refType, refId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    return NextResponse.json({ revisions }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
