import Link from "next/link";
import dbConnect from "@/utils/dbConnect";
import Settings from "@/models/settings";

type MenuItem = { label: string; url: string; openInNewTab?: boolean };

export default async function Footer({
  footerMenu = [],
  quickMenu = [],
}: {
  footerMenu?: MenuItem[];
  quickMenu?: MenuItem[];
}) {
  let siteTitle = "";
  try {
    await dbConnect();
    const settings = await Settings.findOne().select("siteTitle").lean();
    const title = (settings as { siteTitle?: string } | null)?.siteTitle;
    if (title?.trim()) siteTitle = title.trim();
  } catch {
    siteTitle = "My Site";
  }

  const year = new Date().getFullYear();
  const hasFooterLinks = footerMenu.length > 0;
  const hasQuickLinks = quickMenu.length > 0;
  return (
    <footer className="mt-auto border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <p className="text-sm text-slate-600">
            &copy; {year} {siteTitle}. All rights reserved.
          </p>
          <div className="flex flex-wrap gap-6">
            {hasFooterLinks && (
              footerMenu.map((item) => (
                <Link
                  key={item.url + item.label}
                  href={item.url}
                  className="text-sm text-slate-600 hover:text-slate-900"
                  {...(item.openInNewTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  {item.label}
                </Link>
              ))
            )}
          </div>
        </div>
        {hasQuickLinks && (
          <div className="mt-4 pt-4 border-t border-slate-200">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">Quick links</p>
            <div className="flex flex-wrap gap-4">
              {quickMenu.map((item) => (
                <Link
                  key={item.url + item.label}
                  href={item.url}
                  className="text-sm text-slate-600 hover:text-slate-900"
                  {...(item.openInNewTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </footer>
  );
}
