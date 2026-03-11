import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Revision from "@/models/revision";
import Post from "@/models/post";
import Page from "@/models/page";
import Product from "@/models/product";

export async function POST(request: Request) {
  try {
    await dbConnect();
    const body = await request.json();
    const { revisionId } = body ?? {};
    if (!revisionId) {
      return NextResponse.json(
        { error: "revisionId is required" },
        { status: 400 }
      );
    }
    const revision = await Revision.findById(revisionId).lean();
    if (!revision) {
      return NextResponse.json(
        { error: "Revision not found" },
        { status: 404 }
      );
    }
    const { refType, refId, snapshot } = revision;
    if (refType === "Post") {
      const post = await Post.findByIdAndUpdate(
        refId,
        {
          title: snapshot.title,
          content: snapshot.content ?? "",
          excerpt: snapshot.excerpt ?? "",
          status: snapshot.status ?? "draft",
          featuredImage: snapshot.featuredImage,
          categories: snapshot.categories ?? [],
          tags: snapshot.tags ?? [],
          sticky: Boolean(snapshot.sticky),
          customFields: snapshot.customFields ?? {},
        },
        { new: true, runValidators: true }
      )
        .populate("categories", "name slug")
        .populate("tags", "name slug")
        .populate("author", "name email")
        .lean();
      if (!post) {
        return NextResponse.json(
          { error: "Post not found" },
          { status: 404 }
        );
      }
      return NextResponse.json({ post }, { status: 200 });
    }
    if (refType === "Page") {
      const page = await Page.findByIdAndUpdate(
        refId,
        {
          title: snapshot.title,
          content: snapshot.content ?? "",
          excerpt: snapshot.excerpt ?? "",
          status: snapshot.status ?? "draft",
          featuredImage: snapshot.featuredImage,
          customFields: snapshot.customFields ?? {},
        },
        { new: true, runValidators: true }
      ).lean();
      if (!page) {
        return NextResponse.json(
          { error: "Page not found" },
          { status: 404 }
        );
      }
      return NextResponse.json({ page }, { status: 200 });
    }
    if (refType === "Product") {
      const product = await Product.findByIdAndUpdate(
        refId,
        {
          title: snapshot.title,
          content: snapshot.content ?? "",
          excerpt: snapshot.excerpt ?? "",
          status: snapshot.status ?? "draft",
          featuredImage: snapshot.featuredImage,
          productCategories: snapshot.productCategories ?? [],
          productTags: snapshot.productTags ?? [],
          author: snapshot.author ?? undefined,
          sticky: Boolean(snapshot.sticky),
          scheduledAt: snapshot.scheduledAt ?? null,
          customFields: snapshot.customFields ?? {},
        },
        { new: true, runValidators: true }
      )
        .populate("productCategories", "name slug")
        .populate("productTags", "name slug")
        .populate("author", "name email")
        .lean();
      if (!product) {
        return NextResponse.json(
          { error: "Product not found" },
          { status: 404 }
        );
      }
      return NextResponse.json({ product }, { status: 200 });
    }
    return NextResponse.json(
      { error: "Invalid refType" },
      { status: 400 }
    );
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
