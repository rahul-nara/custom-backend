import mongoose from "mongoose";
import slugify from "slugify";

const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Post title is required"],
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
    categories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category",
      },
    ],
    tags: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Tag",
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

postSchema.pre("save", function (this: mongoose.Document & { title?: string; slug?: string }) {
  if (this.isModified("title") && this.title) {
    const base = slugify(this.title, { lower: true, strict: true, trim: true });
    this.slug = base;
  }
});

export default mongoose.models.Post || mongoose.model("Post", postSchema);
