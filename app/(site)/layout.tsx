import dbConnect from "@/utils/dbConnect";
import Page from "@/models/page";
import Menu from "@/models/menu";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";

export type SiteMenuItem = {
  label: string;
  url: string;
  openInNewTab?: boolean;
  children?: SiteMenuItem[];
};

type RawMenuItem = {
  label: string;
  url: string;
  order?: number;
  openInNewTab?: boolean;
  children?: RawMenuItem[];
};

function normalizeMenuItems(raw: RawMenuItem[]): SiteMenuItem[] {
  return (raw ?? [])
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((item) => ({
      label: item.label,
      url: item.url,
      openInNewTab: !!item.openInNewTab,
      children:
        Array.isArray(item.children) && item.children.length > 0
          ? normalizeMenuItems(item.children)
          : undefined,
    }));
}

function flattenMenuItems(items: SiteMenuItem[]): { label: string; url: string; openInNewTab?: boolean }[] {
  const out: { label: string; url: string; openInNewTab?: boolean }[] = [];
  function visit(list: SiteMenuItem[]) {
    for (const item of list) {
      out.push({ label: item.label, url: item.url, openInNewTab: item.openInNewTab });
      if (item.children?.length) visit(item.children);
    }
  }
  visit(items);
  return out;
}

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const navPages: { title: string; slug: string }[] = [];
  const headerMenu: SiteMenuItem[] = [];
  const footerMenu: SiteMenuItem[] = [];
  const quickMenu: SiteMenuItem[] = [];

  try {
    await dbConnect();
    const [pageList, menus] = await Promise.all([
      Page.find({ status: "published" })
        .select("title slug")
        .lean()
        .sort({ updatedAt: -1 }),
      Menu.find().lean(),
    ]);
    navPages.push(...pageList.map((p) => ({ title: p.title, slug: p.slug })));

    for (const menu of menus) {
      const rawItems = (menu as { items?: RawMenuItem[] }).items ?? [];
      const items = normalizeMenuItems(rawItems);
      const location = (menu as { location: string }).location;
      if (location === "header") {
        headerMenu.push(...items);
      } else if (location === "footer") {
        footerMenu.push(...flattenMenuItems(items));
      } else if (location === "quick") {
        quickMenu.push(...flattenMenuItems(items));
      }
    }
  } catch {
    // ignore nav/menu fetch errors
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header navPages={navPages} headerMenu={headerMenu} />
      <main className="flex-1">{children}</main>
      <Footer footerMenu={footerMenu} quickMenu={quickMenu} />
    </div>
  );
}
