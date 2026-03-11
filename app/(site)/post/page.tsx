import dbConnect from "@/utils/dbConnect";
import Post from "@/models/post";
import PostCard from "@/app/components/PostCard";

const LIMIT = 12;

export default async function BlogIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, parseInt(pageParam ?? "1", 10) || 1);
  const skip = (page - 1) * LIMIT;

  await dbConnect();
  const [posts, total] = await Promise.all([
    Post.find({ status: "published" })
      .populate("categories", "name slug")
      .populate("tags", "name slug")
      .populate("author", "name image")
      .lean()
      .sort({ sticky: -1, updatedAt: -1 })
      .skip(skip)
      .limit(LIMIT),
    Post.countDocuments({ status: "published" }),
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

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-8 text-3xl font-bold tracking-tight text-slate-900">
        Blog
      </h1>
      {postsSerialized.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-slate-600">
          No posts yet.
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
                  href={`/post?page=${page - 1}`}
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
                  href={`/post?page=${page + 1}`}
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
