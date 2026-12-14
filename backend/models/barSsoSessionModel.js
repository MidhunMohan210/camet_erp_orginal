import mongoose from "mongoose";

// This collection is the trusted handoff between the ERP backend and the
// separate Bar backend. The raw code is never stored here: only its SHA-256
// hash is persisted, and MongoDB removes expired records automatically.
const barSsoSessionSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true, unique: true, index: true },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SecondaryUser",
      required: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PrimaryUser",
      required: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    permissions: { type: Object, default: {} },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    usedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model("BarSsoSession", barSsoSessionSchema);
