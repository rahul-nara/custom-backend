import mongoose from "mongoose";
import slugify from "slugify";

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Product title is required"],
      trim: true,
    },
    slug: {
      type: String,
      trim: true,
      unique: true,
      lowercase: true,
    },
    content: {
      type: String,
      default: "",
    },
    excerpt: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["draft", "scheduled", "published"],
      default: "draft",
    },
    scheduledAt: {
      type: Date,
      default: null,
    },
    featuredImage: {
      type: String,
      required: [true, "Featured image is required"],
    },
    productCategories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ProductCategory",
      },
    ],
    productTags: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ProductTag",
      },
    ],
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AdminUser",
    },
    sticky: {
      type: Boolean,
      default: false,
    },
    customFields: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

productSchema.pre("save", function (this: mongoose.Document & { title?: string; slug?: string }) {
  if (this.isModified("title") && this.title) {
    const base = slugify(this.title, { lower: true, strict: true, trim: true });
    this.slug = base;
  }
});

export default mongoose.models.Product || mongoose.model("Product", productSchema);
