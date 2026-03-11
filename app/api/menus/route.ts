import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Menu from "@/models/menu";

export type PublicMenuItem = {
  label: string;
  url: string;
  openInNewTab?: boolean;
  children?: PublicMenuItem[];
};

type RawItem = { label: string; url: string; order?: number; openInNewTab?: boolean; children?: RawItem[] };

function normalize(raw: RawItem[]): PublicMenuItem[] {
  return (raw ?? [])
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((item) => ({
      label: item.label,
      url: item.url,
      openInNewTab: !!item.openInNewTab,
      children:
        Array.isArray(item.children) && item.children.length > 0
          ? normalize(item.children)
          : undefined,
    }));
}

export async function GET() {
  try {
    await dbConnect();
    const menus = await Menu.find().lean();
    const header: PublicMenuItem[] = [];
    const footer: PublicMenuItem[] = [];
    const quick: PublicMenuItem[] = [];

    for (const menu of menus) {
      const rawItems = (menu as { items?: RawItem[] }).items ?? [];
      const items = normalize(rawItems);
      const location = (menu as { location: string }).location;
      if (location === "header") header.push(...items);
      else if (location === "footer") footer.push(...items);
      else if (location === "quick") quick.push(...items);
    }

    return NextResponse.json({ header, footer, quick }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
