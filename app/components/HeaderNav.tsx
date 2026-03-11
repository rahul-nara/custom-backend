"use client";

import Link from "next/link";
import { useState } from "react";

export type SiteMenuItem = {
  label: string;
  url: string;
  openInNewTab?: boolean;
  children?: SiteMenuItem[];
};

function NavItem({ item, depth = 0 }: { item: SiteMenuItem; depth?: number }) {
  const [open, setOpen] = useState(false);
  const hasChildren = (item.children?.length ?? 0) > 0;

  if (hasChildren) {
    return (
      <div
        className="relative group"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
      >
        <button
          type="button"
          className="text-slate-600 hover:text-slate-900 transition-colors flex items-center gap-0.5"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-haspopup="true"
        >
          {item.label}
          <svg
            className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        {open && (
          <div
            className={`absolute pt-1 z-50 ${depth === 0 ? "left-0 top-full min-w-[180px]" : "left-full top-0 ml-1 min-w-[160px]"}`}
          >
            <div className="bg-white border border-slate-200 rounded-lg shadow-lg py-1">
              {item.children!.map((child) => (
                <div key={child.url + child.label} className="px-1">
                  {(child.children?.length ?? 0) > 0 ? (
                    <NavItem item={child} depth={depth + 1} />
                  ) : (
                    <Link
                      href={child.url}
                      className="block px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 hover:text-slate-900 rounded-md"
                      {...(child.openInNewTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    >
                      {child.label}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <Link
      href={item.url}
      className="text-slate-600 hover:text-slate-900 transition-colors"
      {...(item.openInNewTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {item.label}
    </Link>
  );
}

export function HeaderNav({ items }: { items: SiteMenuItem[] }) {
  return (
    <>
      {items.map((item) => (
        <NavItem key={item.url + item.label} item={item} />
      ))}
    </>
  );
}
