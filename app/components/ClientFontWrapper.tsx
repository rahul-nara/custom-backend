"use client";

import { usePathname } from "next/navigation";
import { Geist, Tomorrow } from "next/font/google";

const geist = Geist({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const tomorrow = Tomorrow({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export default function ClientFontWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");
  const fontClass = isAdmin ? tomorrow.className : geist.className;
  return <div className={fontClass}>{children}</div>;
}
