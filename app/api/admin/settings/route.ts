import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Settings from "@/models/settings";

export async function GET() {
  try {
    await dbConnect();
    let settings = await Settings.findOne().lean();
    if (!settings) {
      await Settings.create({
        siteTitle: "My Site",
        logo: "",
        favicon: "",
        metaDescription: "",
      });
      settings = await Settings.findOne().lean();
    }
    return NextResponse.json({ settings: settings ?? {} }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: (err as Error).message ?? "Failed to get settings" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    await dbConnect();
    const body = await request.json();
    const { siteTitle, logo, favicon, metaDescription } = body ?? {};
    const update: Record<string, unknown> = {};
    if (typeof siteTitle === "string") update.siteTitle = siteTitle.trim();
    if (typeof logo === "string") update.logo = logo.trim();
    if (typeof favicon === "string") update.favicon = favicon.trim();
    if (typeof metaDescription === "string") update.metaDescription = metaDescription.trim();
    if (Object.keys(update).length === 0) {
      return NextResponse.json(
        { error: "No valid fields to update" },
        { status: 400 }
      );
    }

    const settings = await Settings.findOneAndUpdate(
      {},
      { $set: update },
      { new: true, upsert: true, runValidators: true }
    ).lean();

    return NextResponse.json({ settings }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: (err as Error).message ?? "Failed to update settings" },
      { status: 500 }
    );
  }
}
