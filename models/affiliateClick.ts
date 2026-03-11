import mongoose from "mongoose";

const affiliateClickSchema = new mongoose.Schema(
  {
    clickId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    offerUrl: {
      type: String,
      required: true,
      trim: true,
    },
    sub1: { type: String, default: null, trim: true },
    sub2: { type: String, default: null, trim: true },
    sub3: { type: String, default: null, trim: true },
    ip: { type: String, default: null, trim: true },
    userAgent: { type: String, default: null },
    referer: { type: String, default: null },
  },
  { timestamps: true }
);

affiliateClickSchema.index({ clickId: 1 });
affiliateClickSchema.index({ createdAt: -1 });
affiliateClickSchema.index({ sub1: 1, sub2: 1, sub3: 1 });

export default mongoose.models.AffiliateClick ||
  mongoose.model("AffiliateClick", affiliateClickSchema);
