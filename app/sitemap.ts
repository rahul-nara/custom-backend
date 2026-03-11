import type { MetadataRoute } from "next";
import dbConnect from "@/utils/dbConnect";
import Post from "@/models/post";
import Page from "@/models/page";
import Category from "@/models/category";
import "@/models/user";
import config from "@/config";

const baseUrl = config.SITE_URL;
const origin = baseUrl?.startsWith("http") ? baseUrl : `https://${baseUrl}`;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await dbConnect();

  const [
    posts,
    pages,
    categories,
    authorIds,
  ] = await Promise.all([
    Post.find({ status: "published" })
      .select("slug updatedAt")
      .lean()
      .sort({ updatedAt: -1 }),
    Page.find({ status: "published" })
      .select("slug updatedAt")
      .lean()
      .sort({ updatedAt: -1 }),
    Category.find().select("slug updatedAt").lean(),
    Post.distinct("author", { status: "published" }),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: origin,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${origin}/post`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${origin}/category`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${origin}/authors`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.7,
    },
  ];

  const postUrls: MetadataRoute.Sitemap = (posts as { slug: string; updatedAt?: Date }[]).map(
    (p) => ({
      url: `${origin}/post/${p.slug}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })
  );

  const pageUrls: MetadataRoute.Sitemap = (pages as { slug: string; updatedAt?: Date }[]).map(
    (p) => ({
      url: `${origin}/${p.slug}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })
  );

  const categoryUrls: MetadataRoute.Sitemap = (
    categories as { slug: string; updatedAt?: Date }[]
  ).map((c) => ({
    url: `${origin}/category/${c.slug}`,
    lastModified: c.updatedAt ? new Date(c.updatedAt) : new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  const authorUrls: MetadataRoute.Sitemap = (authorIds as { toString(): string }[]).map((id) => ({
    url: `${origin}/authors/${id.toString()}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.5,
  }));

  return [
    ...staticRoutes,
    ...postUrls,
    ...pageUrls,
    ...categoryUrls,
    ...authorUrls,
  ];
}
