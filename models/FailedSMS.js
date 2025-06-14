import mongoose from "mongoose";

const failedSMSSchema = new mongoose.Schema({
  number: { type: String, required: true },
  message: { type: String, required: true },
  error: { type: String },
  retryCount: { type: Number, default: 0 },
  lastTriedAt: { type: Date, default: Date.now },
  status: {
    type: String,
    enum: ["pending", "failed", "success"],
    default: "pending",
  },
  smsLogRef: { type: mongoose.Schema.Types.ObjectId, ref: "SMSLog" }, // added
}, { timestamps: true });


export default mongoose.model("FailedSMS", failedSMSSchema);
