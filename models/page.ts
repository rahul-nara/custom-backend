import mongoose from "mongoose";
import slugify from "slugify";

const pageSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Page title is required"],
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
      enum: ["draft", "published"],
      default: "draft",
    },
    featuredImage: {
      type: String,
      required: [true, "Featured image is required"],
    },
    customFields: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

pageSchema.pre("save", function (this: mongoose.Document & { title?: string; slug?: string }) {
  if (this.isModified("title") && this.title) {
    const base = slugify(this.title, { lower: true, strict: true, trim: true });
    this.slug = base;
  }
});

export default mongoose.models.Page || mongoose.model("Page", pageSchema);
