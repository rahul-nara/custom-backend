import Link from "next/link";
import { HeaderNav, type SiteMenuItem } from "./HeaderNav";
import dbConnect from "@/utils/dbConnect";
import Settings from "@/models/settings";
import Image from "next/image";

type NavLink = { title: string; slug: string };

export default async function Header({
  navPages,
  headerMenu = [],
}: {
  navPages: NavLink[];
  headerMenu?: SiteMenuItem[];
}) {
  let headerLogo = "";
  try {
    await dbConnect();
    const settings = await Settings.findOne().select("logo").lean();
    headerLogo = (settings as { logo?: string } | null)?.logo ?? "";
    if (headerLogo?.trim()) headerLogo = headerLogo.trim();
  } catch {
    headerLogo = "/images/logo.svg";
  }
  const hasCustomMenu = headerMenu.length > 0;
  return (
    <header className="border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="text-xl font-semibold tracking-tight text-slate-900 w-[100px] h-[30px]">
          <Image src={headerLogo} alt="Antivirus Reviews" width={100} height={30} className="w-full h-full object-contain" />
        </Link>
        <nav className="flex items-center gap-6" aria-label="Main">
          {hasCustomMenu ? (
            <HeaderNav items={headerMenu} />
          ) : (
            <>
              <Link
                href="/"
                className="text-slate-600 hover:text-slate-900 transition-colors"
              >
                Home
              </Link>
              <Link
                href="/post"
                className="text-slate-600 hover:text-slate-900 transition-colors"
              >
                Blog
              </Link>
              <Link
                href="/category"
                className="text-slate-600 hover:text-slate-900 transition-colors"
              >
                Categories
              </Link>
              <Link
                href="/authors"
                className="text-slate-600 hover:text-slate-900 transition-colors"
              >
                Authors
              </Link>
              {navPages.map((p) => (
                <Link
                  key={p.slug}
                  href={`/${p.slug}`}
                  className="text-slate-600 hover:text-slate-900 transition-colors"
                >
                  {p.title}
                </Link>
              ))}
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
