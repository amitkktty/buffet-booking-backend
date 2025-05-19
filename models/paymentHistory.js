import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";

const paymentHistorySchema = new mongoose.Schema ({
  id: {
    type: String,
    default: () => `Pay-${uuidv4()}`,
  },
  bookingId: {
    type: String,
    required: true,
  },
  userId: {
    type: String,
    required: true,
  },
   branchUUID: {
    type: String,
    required: true, 
  },
  paidAmount: {
    type: Number,
    required: true,
  },
  paymentMode: {
    type: String,
    enum: ["cash", "upi", "card"],
    default: "cash",
  },
  receivedBy: {
    type: String, 
  },
  paymentDate: {
    type: Date,
    default: Date.now,
  },
  txnId: {
  type: String,
  default: null
  },
});


export default mongoose.model("PaymentHistory", paymentHistorySchema);
