import mongoose from "mongoose";

const menuItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    order: { type: Number, default: 0 },
    openInNewTab: { type: Boolean, default: false },
  },
  { _id: true }
);

// Multi-level sub-menus (recursive)
menuItemSchema.add({ children: [menuItemSchema] });

const menuSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Menu name is required"],
      trim: true,
    },
    location: {
      type: String,
      required: true,
      enum: { values: ["header", "footer", "quick"], message: "Location must be header, footer, or quick" },
    },
    items: {
      type: [menuItemSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export type MenuItemType = {
  _id?: mongoose.Types.ObjectId;
  label: string;
  url: string;
  order: number;
  openInNewTab?: boolean;
  children?: MenuItemType[];
};

export default mongoose.models.Menu || mongoose.model("Menu", menuSchema);
