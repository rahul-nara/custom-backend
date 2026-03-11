import { notFound } from "next/navigation";
import Link from "next/link";
import dbConnect from "@/utils/dbConnect";
import Post from "@/models/post";
import Image from "next/image";

export default async function SinglePostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await dbConnect();
  const post = await Post.findOne({ slug, status: "published" })
    .populate("categories", "name slug featuredImage")
    .populate("tags", "name slug")
    .populate("author", "name email image description")
    .lean();

  if (!post) notFound();

  const p = post as {
    _id: unknown;
    title: string;
    content: string;
    excerpt?: string;
    featuredImage: string;
    updatedAt: Date;
    author?: { _id: unknown; name: string; image?: string; description?: string } | null;
    categories?: { _id: unknown; name: string; slug: string }[];
    tags?: { _id: unknown; name: string; slug: string }[];
  };

  const date = p.updatedAt
    ? new Date(p.updatedAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <article>
        {p.categories?.length ? (
          <div className="mb-4 flex flex-wrap gap-2">
            {p.categories.map((c) => (
              <Link
                key={String(c._id)}
                href={`/category/${c.slug}`}
                className="rounded bg-slate-100 px-2 py-1 text-sm font-medium text-slate-600 hover:bg-slate-200"
              >
                {c.name}
              </Link>
            ))}
          </div>
        ) : null}
        <h1 className="mb-4 text-4xl font-bold tracking-tight text-slate-900">
          {p.title}
        </h1>
        <div className="mb-6 flex flex-wrap items-center gap-3 text-sm text-slate-600">
          <span>{date}</span>
          {p.author ? (
            <>
              <span aria-hidden>·</span>
              <Link
                href={`/authors/${p.author._id}`}
                className="font-medium hover:text-slate-900"
              >
                {p.author.name}
              </Link>
            </>
          ) : null}
        </div>
        {p.featuredImage ? (
          <div className="relative mb-8 aspect-[2/1] w-full overflow-hidden rounded-xl bg-slate-100">
            <Image
              src={p.featuredImage}
              alt={p.title}
              fill
              className="object-cover"
              priority
              sizes="(max-width: 768px) 100vw, 672px"
            />
          </div>
        ) : null}
        {p.excerpt ? (
          <p className="mb-6 text-lg text-slate-600">{p.excerpt}</p>
        ) : null}
        <div
          className="prose prose-slate max-w-none prose-headings:font-semibold prose-a:text-slate-700 prose-img:rounded-lg"
          dangerouslySetInnerHTML={{ __html: p.content || "" }}
        />
      </article>
      <nav className="mt-10 border-t border-slate-200 pt-6">
        <Link
          href="/post"
          className="text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          ← Back to blog
        </Link>
      </nav>
    </div>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await dbConnect();
  const post = await Post.findOne({ slug, status: "published" })
    .select("title excerpt")
    .lean();
  if (!post) return { title: "Post not found" };
  const p = post as { title: string; excerpt?: string };
  return {
    title: p.title,
    description: p.excerpt || undefined,
  };
}
