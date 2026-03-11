import type { MetadataRoute } from "next";
import config from "@/config";

const baseUrl = config.SITE_URL;
const origin = baseUrl?.startsWith("http") ? baseUrl : `https://${baseUrl}`;

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin/"],
    },
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}
