import { notFound } from "next/navigation";
import Link from "next/link";
import dbConnect from "@/utils/dbConnect";
import AdminUser from "@/models/user";
import Post from "@/models/post";
import PostCard from "@/app/components/PostCard";
import Image from "next/image";

export default async function AuthorDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await dbConnect();
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(slug);
  const author = await AdminUser.findOne(
    isObjectId ? { $or: [{ slug }, { _id: slug }] } : { slug }
  )
    .select("-password")
    .lean();
  if (!author) notFound();
  const authorId = (author as { _id: unknown })._id?.toString();

  const posts = await Post.find({ author: authorId, status: "published" })
    .populate("categories", "name slug")
    .populate("tags", "name slug")
    .populate("author", "name image")
    .lean()
    .sort({ updatedAt: -1 });

  const a = author as {
    _id: unknown;
    name: string;
    image?: string;
    description?: string;
  };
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
      <nav className="mb-6 text-sm text-slate-600">
        <Link href="/authors" className="hover:text-slate-900">
          Authors
        </Link>
        <span className="mx-2">/</span>
        <span className="font-medium text-slate-900">{a.name}</span>
      </nav>

      <div className="mb-10 flex flex-wrap items-start gap-6 border-b border-slate-200 pb-10">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full bg-slate-200">
          {a.image ? (
            <Image
              src={a.image}
              alt={a.name}
              fill
              className="object-cover"
              sizes="96px"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-3xl font-semibold text-slate-500">
              {a.name.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            {a.name}
          </h1>
          <p className="mt-1 text-slate-600">
            {postsSerialized.length} {postsSerialized.length === 1 ? "post" : "posts"}
          </p>
          {a.description ? (
            <p className="mt-3 max-w-2xl text-slate-600">{a.description}</p>
          ) : null}
        </div>
      </div>

      <h2 className="mb-6 text-xl font-semibold text-slate-900">Posts</h2>
      {postsSerialized.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-slate-600">
          No posts yet.
        </p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {postsSerialized.map((post) => (
            <PostCard key={post._id} post={post} />
          ))}
        </div>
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
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(slug);
  const author = await AdminUser.findOne(
    isObjectId ? { $or: [{ slug }, { _id: slug }] } : { slug }
  )
    .select("name description")
    .lean();
  if (!author) return { title: "Author not found" };
  const a = author as { name: string; description?: string };
  return {
    title: a.name,
    description: a.description || undefined,
  };
}