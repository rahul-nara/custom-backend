import mongoose from "mongoose";

const affiliateConversionSchema = new mongoose.Schema(
  {
    clickId: {
      type: String,
      required: true,
      trim: true,
    },
    payout: { type: Number, default: 0 },
    currency: { type: String, default: "USD", trim: true },
    status: { type: String, default: "approved", trim: true },
    customData: { type: mongoose.Schema.Types.Mixed, default: null },
    postbackAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

affiliateConversionSchema.index({ clickId: 1 });
affiliateConversionSchema.index({ postbackAt: -1 });
affiliateConversionSchema.index({ status: 1 });

export default mongoose.models.AffiliateConversion ||
  mongoose.model("AffiliateConversion", affiliateConversionSchema);
