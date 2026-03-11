import type { Metadata } from "next";
import "./globals.css";
import ClientFontWrapper from "./components/ClientFontWrapper";
import config from "@/config";
import Settings from "@/models/settings";
import dbConnect from "@/utils/dbConnect";

const baseUrl = config.SITE_URL;
const origin = baseUrl?.startsWith("http") ? baseUrl : `https://${baseUrl}`;

export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: {
    default: "Antivirus Reviews | Best Antivirus & Security Software Guides",
    template: "%s | Antivirus Reviews",
  },
  description:
    "Honest reviews and guides to help you choose the best antivirus and security software. Compare top antivirus programs and stay protected.",
  keywords: ["antivirus reviews", "security software", "antivirus comparison", "best antivirus"],
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Antivirus Reviews",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let favicon = "";
  try {
    await dbConnect();
    const settings = await Settings.findOne().select("favicon").lean();
    favicon = (settings as { favicon?: string } | null)?.favicon ?? "";
  } catch {
    favicon = "/images/next.svg";
  }
  return (
    <html lang="en">
      <head>
        <link rel="icon" href={favicon} />
      </head>
      <body>
          <ClientFontWrapper>
            {children}
          </ClientFontWrapper>
      </body>
    </html>
  );
}
