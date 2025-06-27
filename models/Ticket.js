import mongoose from "mongoose";

const ticketSchema = new mongoose.Schema(
  {
    userUUID: { type: String, required: true, index: true },
    branchUUID: { type: String, default: null, index: true }, // null = admin-only ticket
    subject: { type: String, required: true },
    message: { type: String, required: true },
    response: {
      message: { type: String, default: null },
      responderUUID: { type: String, default: null },
      responderRole: { type: String, enum: ["admin", "branch"], default: null },
      respondedAt: { type: Date },
    },
    status: { type: String, enum: ["open", "closed"], default: "open" },
  },
  { timestamps: true }
);

export default mongoose.model("Ticket", ticketSchema);
