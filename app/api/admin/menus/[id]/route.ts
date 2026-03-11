import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Menu from "@/models/menu";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;
    const menu = await Menu.findById(id).lean();
    if (!menu) {
      return NextResponse.json({ error: "Menu not found" }, { status: 404 });
    }
    return NextResponse.json({ menu }, { status: 200 });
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
    const menu = await Menu.findByIdAndUpdate(
      id,
      {
        name: name.trim(),
        location,
        items: Array.isArray(items) ? items : [],
      },
      { new: true, runValidators: true }
    ).lean();
    if (!menu) {
      return NextResponse.json({ error: "Menu not found" }, { status: 404 });
    }
    return NextResponse.json({ menu }, { status: 200 });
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
    const menu = await Menu.findByIdAndDelete(id);
    if (!menu) {
      return NextResponse.json({ error: "Menu not found" }, { status: 404 });
    }
    return NextResponse.json({ message: "Menu deleted successfully" }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
