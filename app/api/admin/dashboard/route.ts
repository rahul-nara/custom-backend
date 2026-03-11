import { NextResponse } from "next/server";
import dbConnect from "@/utils/dbConnect";
import Post from "@/models/post";
import Page from "@/models/page";
import Category from "@/models/category";
import Tag from "@/models/tag";
import AdminUser from "@/models/user";
import Product from "@/models/product";
import ProductCategory from "@/models/productCategory";
import ProductTag from "@/models/productTag";

export async function GET() {
  try {
    await dbConnect();
    const [
      postsCount,
      pagesCount,
      usersCount,
      categoriesCount,
      tagsCount,
      recentPosts,
      productsCount,
      productCategoriesCount,
      productTagsCount,
      recentProducts,
    ] = await Promise.all([
      Post.countDocuments(),
      Page.countDocuments(),
      AdminUser.countDocuments(),
      Category.countDocuments(),
      Tag.countDocuments(),
      Post.find()
        .sort({ updatedAt: -1 })
        .limit(5)
        .select("title slug status updatedAt")
        .lean(),
      Product.countDocuments(),
      ProductCategory.countDocuments(),
      ProductTag.countDocuments(),
      Product.find()
        .sort({ updatedAt: -1 })
        .limit(5)
        .select("title slug status updatedAt")
        .lean(),
    ]);
    return NextResponse.json(
      {
        postsCount,
        pagesCount,
        usersCount,
        categoriesCount,
        tagsCount,
        recentPosts,
        productsCount,
        productCategoriesCount,
        productTagsCount,
        recentProducts,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 }
    );
  }
}
