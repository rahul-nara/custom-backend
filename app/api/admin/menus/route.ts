import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Menu from "@/models/menu";

export async function GET() {
  try {
    await dbConnect();
    const menus = await Menu.find().lean().sort({ location: 1, createdAt: -1 });
    return NextResponse.json({ menus }, { status: 200 });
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
    const { name, location, items } = body ?? {};
    if (!name || !location) {
      return NextResponse.json(
        { error: "Name and location are required" },
        { status: 400 }
      );
    }
    const validLocations = ["header", "footer", "quick"];
    if (!validLocations.includes(location)) {
      return NextResponse.json(
        { error: "Location must be header, footer, or quick" },
        { status: 400 }
      );
    }
    const menu = await Menu.create({
      name: name.trim(),
      location,
      items: Array.isArray(items) ? items : [],
    });
    return NextResponse.json({ menu }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
