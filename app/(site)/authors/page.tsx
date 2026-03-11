import Link from "next/link";
import dbConnect from "@/utils/dbConnect";
import AdminUser from "@/models/user";
import Post from "@/models/post";
import Image from "next/image";

export default async function AuthorsListPage() {
  await dbConnect();
  const authorIds = await Post.distinct("author", { status: "published" });
  if (authorIds.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="mb-8 text-3xl font-bold tracking-tight text-slate-900">
          Authors
        </h1>
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-slate-600">
          No authors yet.
        </p>
      </div>
    );
  }

  const counts = await Post.aggregate([
    { $match: { status: "published", author: { $in: authorIds } } },
    { $group: { _id: "$author", count: { $sum: 1 } } },
  ]);
  const countMap = Object.fromEntries(
    counts.map((c) => [c._id.toString(), c.count])
  );

  const users = await AdminUser.find({ })
    .select("-password")
    .lean();

  const authors = users.map((u) => {
    const uu = u as { _id: { toString: () => string }; name: string; image?: string; description?: string; slug?: string };
    const id = uu._id.toString();
    return {
      _id: id,
      slug: uu.slug || id,
      name: uu.name,
      image: uu.image,
      description: uu.description,
      postCount: countMap[id] ?? 0,
    };
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-8 text-3xl font-bold tracking-tight text-slate-900">
        Authors
      </h1>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {authors.map((author) => (
          <Link
            key={author._id}
            href={`/authors/${author.slug}`}
            className="group flex gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full bg-slate-200">
              {author.image ? (
                <Image
                  src={author.image}
                  alt={author.name}
                  fill
                  className="object-cover"
                  sizes="64px"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-2xl font-semibold text-slate-500">
                  {author.name.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold text-slate-900 group-hover:text-slate-700">
                {author.name}
              </h2>
              <p className="text-sm text-slate-500">
                {author.postCount} {author.postCount === 1 ? "post" : "posts"}
              </p>
              {author.description ? (
                <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                  {author.description}
                </p>
              ) : null}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
