import Link from "next/link";
import Image from "next/image";

type Author = { _id: string; name: string; image?: string | null } | null;
type Cat = { _id: string; name: string; slug: string };
type Tag = { _id: string; name: string; slug: string };

type Post = {
  _id: string;
  title: string;
  slug: string;
  excerpt?: string;
  featuredImage: string;
  author?: Author;
  categories?: Cat[];
  tags?: Tag[];
  updatedAt: string;
};

export default function PostCard({ post }: { post: Post }) {
  const date = post.updatedAt
    ? new Date(post.updatedAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";

  return (
    <article className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <Link href={`/post/${post.slug}`} className="block">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
          <Image
            src={post.featuredImage}
            alt={post.title}
            fill
            className="object-cover transition-transform group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        </div>
        <div className="p-4">
          <h2 className="mb-2 text-lg font-semibold text-slate-900 line-clamp-2 group-hover:text-slate-700">
            {post.title}
          </h2>
          {post.excerpt ? (
            <p className="mb-3 line-clamp-2 text-sm text-slate-600">
              {post.excerpt}
            </p>
          ) : null}
        </div>
      </Link>
      <div className="px-4 pb-4">
        {post.categories?.length ? (
          <div className="mb-2 flex flex-wrap gap-1">
            {post.categories.slice(0, 2).map((c) => (
              <Link
                key={c._id}
                href={`/category/${c.slug}`}
                className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 hover:bg-slate-200"
              >
                {c.name}
              </Link>
            ))}
          </div>
        ) : null}
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>{date}</span>
          {post.author ? (
            <Link
              href={`/authors/${post.author._id}`}
              className="hover:text-slate-700"
            >
              {post.author.name}
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}
