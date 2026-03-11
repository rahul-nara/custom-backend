import mongoose from "mongoose";

const revisionSchema = new mongoose.Schema(
  {
    refType: {
      type: String,
      required: true,
      enum: ["Post", "Page", "Product"],
    },
    refId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    snapshot: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AdminUser",
    },
  },
  { timestamps: true }
);

revisionSchema.index({ refType: 1, refId: 1, createdAt: -1 });

export default mongoose.models.Revision || mongoose.model("Revision", revisionSchema);
