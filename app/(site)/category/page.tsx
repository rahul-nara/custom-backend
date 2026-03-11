import Link from "next/link";
import dbConnect from "@/utils/dbConnect";
import Category from "@/models/category";
import Image from "next/image";

export default async function CategoriesListPage() {
  await dbConnect();
  const categories = await Category.find().lean().sort({ name: 1 });

  const list = categories.map((c) => ({
    _id: (c as { _id: unknown })._id?.toString(),
    name: (c as { name: string }).name,
    slug: (c as { slug: string }).slug,
    description: (c as { description?: string }).description,
    featuredImage: (c as { featuredImage: string }).featuredImage,
  }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-8 text-3xl font-bold tracking-tight text-slate-900">
        Categories
      </h1>
      {list.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-slate-600">
          No categories yet.
        </p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((cat) => (
            <Link
              key={cat._id}
              href={`/category/${cat.slug}`}
              className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                <Image
                  src={cat.featuredImage}
                  alt={cat.name}
                  fill
                  className="object-cover transition-transform group-hover:scale-105"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                />
              </div>
              <div className="p-4">
                <h2 className="text-lg font-semibold text-slate-900 group-hover:text-slate-700">
                  {cat.name}
                </h2>
                {cat.description ? (
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                    {cat.description}
                  </p>
                ) : null}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
