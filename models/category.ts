import mongoose from "mongoose";
import slugify from "slugify";

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      unique: true,
    },
    slug: {
      type: String,
      trim: true,
      unique: true,
      lowercase: true,
    },
    featuredImage: {
      type: String,
      required: [true, "Featured image is required"],
    },
    description: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

categorySchema.pre("save", function (this: mongoose.Document & { name?: string; slug?: string }) {
  if (this.isModified("name") && this.name) {
    const base = slugify(this.name, { lower: true, strict: true, trim: true });
    this.slug = base;
  }
});

export default mongoose.models.Category || mongoose.model("Category", categorySchema);
