import mongoose from "mongoose";
import uniqueValidator from "mongoose-unique-validator";
import bcrypt from "bcrypt";
import slugify from "slugify";

export const adminUserSchema = new mongoose.Schema({
        name: {
            type: String,
            required: [true, "Please enter your name"],
            trim: true,
            minLength: 1,
            maxLength: 20,
        },
        email: {
            type: String,
            required: [true, "Please enter your email"],
            unique: true,
            index: true,
            lowercase: true,
            trim: true,
            match: [
                /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
                "Please enter a valid email address",
            ],
        },
        password: String,
        role: {
            type: String,
            enum: ["admin", "editor", "user"],
            default: "user",
        },
        image: String,
        description: String,
        slug: {
            type: String,
            trim: true,
            sparse: true,
            unique: true,
            lowercase: true,
        },
        resetCode: {
            data: String,
            expiresAt: {
                type: Date,
                default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
            },
        },
    }, { timestamps: true });

adminUserSchema.plugin(uniqueValidator, { message: "Email already exists" });

adminUserSchema.pre("save", async function (this: mongoose.Document & { password?: string; isModified: (key: string) => boolean }) {
    if (!this.isModified("password") || !this.password) return;
    this.password = await bcrypt.hash(this.password, 10);
});

adminUserSchema.pre("save", async function (this: mongoose.Document & {
    name: string;
    slug?: string;
    _id: mongoose.Types.ObjectId;
    isModified: (key: string) => boolean;
    isNew: boolean;
  }) {
    if (!this.isNew && !this.isModified("name")) return;
    if (this.slug && !this.isModified("name")) return;

    const rawName = typeof this.name === "string" ? this.name.trim() : "";
    const base = rawName
      ? slugify(rawName, { lower: true, strict: true, trim: true })
      : "";

    const baseSlug = base || `user-${this._id?.toString() || Date.now()}`;

    let slug = baseSlug;
    let count = 1;
    const Model = this.constructor as mongoose.Model<mongoose.Document>;

    while (
      await Model.exists({
        slug,
        _id: { $ne: this._id },
      })
    ) {
      slug = `${baseSlug}-${count++}`;
    }

    this.slug = slug;
  });
  

export default mongoose.models.AdminUser || mongoose.model("AdminUser", adminUserSchema);