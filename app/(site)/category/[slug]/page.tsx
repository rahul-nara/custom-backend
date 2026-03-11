import { notFound } from "next/navigation";
import dbConnect from "@/utils/dbConnect";
import Category from "@/models/category";
import Post from "@/models/post";
import PostCard from "@/app/components/PostCard";
import Link from "next/link";

const LIMIT = 12;

export default async function CategoryPostsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, parseInt(pageParam ?? "1", 10) || 1);
  const skip = (page - 1) * LIMIT;

  await dbConnect();
  const category = await Category.findOne({ slug }).lean();
  if (!category) notFound();

  const catId = (category as { _id: unknown })._id;
  const [posts, total] = await Promise.all([
    Post.find({ status: "published", categories: catId })
      .populate("categories", "name slug")
      .populate("tags", "name slug")
      .populate("author", "name image")
      .lean()
      .sort({ sticky: -1, updatedAt: -1 })
      .skip(skip)
      .limit(LIMIT),
    Post.countDocuments({ status: "published", categories: catId }),
  ]);

  const postsSerialized = posts.map((p) => ({
    ...p,
    _id: (p as { _id: unknown })._id?.toString(),
    updatedAt: (p as { updatedAt: Date }).updatedAt?.toISOString?.(),
    author: p.author
      ? {
          _id: (p.author as { _id: unknown })._id?.toString(),
          name: (p.author as { name: string }).name,
          image: (p.author as { image?: string }).image,
        }
      : null,
    categories: (p.categories ?? []).map((c: { _id: unknown; name: string; slug: string }) => ({
      _id: c._id?.toString(),
      name: c.name,
      slug: c.slug,
    })),
    tags: (p.tags ?? []).map((t: { _id: unknown; name: string; slug: string }) => ({
      _id: t._id?.toString(),
      name: t.name,
      slug: t.slug,
    })),
  }));

  const catName = (category as { name: string }).name;
  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <nav className="mb-6 text-sm text-slate-600">
        <Link href="/category" className="hover:text-slate-900">
          Categories
        </Link>
        <span className="mx-2">/</span>
        <span className="font-medium text-slate-900">{catName}</span>
      </nav>
      <h1 className="mb-8 text-3xl font-bold tracking-tight text-slate-900">
        {catName}
      </h1>
      {postsSerialized.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-slate-600">
          No posts in this category yet.
        </p>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {postsSerialized.map((post) => (
              <PostCard key={post._id} post={post} />
            ))}
          </div>
          {totalPages > 1 ? (
            <nav
              className="mt-10 flex items-center justify-center gap-2"
              aria-label="Pagination"
            >
              {page > 1 ? (
                <a
                  href={`/category/${slug}?page=${page - 1}`}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Previous
                </a>
              ) : null}
              <span className="px-4 py-2 text-sm text-slate-600">
                Page {page} of {totalPages}
              </span>
              {page < totalPages ? (
                <a
                  href={`/category/${slug}?page=${page + 1}`}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Next
                </a>
              ) : null}
            </nav>
          ) : null}
        </>
      )}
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
  const category = await Category.findOne({ slug }).select("name description").lean();
  if (!category) return { title: "Category not found" };
  const c = category as { name: string; description?: string };
  return {
    title: c.name,
    description: c.description || undefined,
  };
}
