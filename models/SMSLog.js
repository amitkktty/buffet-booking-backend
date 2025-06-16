import mongoose from "mongoose";

const smsLogSchema = new mongoose.Schema({
  number: { type: String, required: true },
  message: { type: String, required: true },
  status: { type: String, enum: ["sent", "pending", "failed"], default: "sent" },
  sentAt: { type: Date, default: Date.now },
  error: { type: String, default: null },
}, { timestamps: true });

export default mongoose.model("SMSLog", smsLogSchema);
