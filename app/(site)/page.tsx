import dbConnect from "@/utils/dbConnect";
import Post from "@/models/post";
import "@/models/category";
import "@/models/tag";
import "@/models/user";
import PostCard from "@/app/components/PostCard";
import Link from "next/link";

const LIMIT = 12;

export const metadata = {
  title: "Antivirus Reviews",
  description:
    "Honest reviews and guides to help you choose the best antivirus and security software.",
};

export default async function HomePage() {
  await dbConnect();
  const posts = await Post.find({ status: "published" })
    .sort({ sticky: -1, updatedAt: -1 })
    .limit(LIMIT)
    .populate("categories", "name slug")
    .populate("tags", "name slug")
    .populate("author", "name image")
    .lean();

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

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <section className="mb-12 text-center">
        <h1 className="mb-4 text-4xl font-bold tracking-tight text-slate-900 md:text-5xl">
          Antivirus Reviews
        </h1>
        <p className="mx-auto max-w-2xl text-lg text-slate-600">
          Honest reviews and guides to help you choose the best antivirus and security software.
        </p>
      </section>

      <section>
        <h2 className="mb-6 text-2xl font-semibold text-slate-900">Latest articles</h2>
        {postsSerialized.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-slate-600">
            No posts yet. Check back soon.
          </p>
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {postsSerialized.map((post) => (
                <PostCard key={post._id} post={post} />
              ))}
            </div>
            <div className="mt-8 text-center">
              <Link
                href="/post"
                className="inline-flex items-center rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
              >
                View all posts
              </Link>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
