import { notFound } from "next/navigation";
import dbConnect from "@/utils/dbConnect";
import Page from "@/models/page";
import Image from "next/image";

const RESERVED_SLUGS = ["post", "category", "authors", "admin", "api"];

export default async function CmsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (RESERVED_SLUGS.includes(slug)) notFound();

  await dbConnect();
  const page = await Page.findOne({ slug, status: "published" }).lean();
  if (!page) notFound();

  const title = (page as { title: string }).title;
  const content = (page as { content: string }).content;
  const featuredImage = (page as { featuredImage: string }).featuredImage;
  const excerpt = (page as { excerpt?: string }).excerpt;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <article>
        <h1 className="mb-4 text-4xl font-bold tracking-tight text-slate-900">
          {title}
        </h1>
        {excerpt ? (
          <p className="mb-6 text-lg text-slate-600">{excerpt}</p>
        ) : null}
        {featuredImage ? (
          <div className="relative mb-8 aspect-[2/1] w-full overflow-hidden rounded-xl bg-slate-100">
            <Image
              src={featuredImage}
              alt={title}
              fill
              className="object-cover"
              priority
              sizes="(max-width: 768px) 100vw, 672px"
            />
          </div>
        ) : null}
        <div
          className="prose prose-slate max-w-none prose-headings:font-semibold prose-a:text-slate-700 prose-img:rounded-lg"
          dangerouslySetInnerHTML={{ __html: content || "" }}
        />
      </article>
    </div>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (RESERVED_SLUGS.includes(slug)) return { title: "Not found" };
  await dbConnect();
  const page = await Page.findOne({ slug, status: "published" })
    .select("title excerpt")
    .lean();
  if (!page) return { title: "Not found" };
  const p = page as { title: string; excerpt?: string };
  return {
    title: p.title,
    description: p.excerpt || undefined,
  };
}
