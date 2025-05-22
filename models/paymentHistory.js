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
  amount:{
    type: Number,
    required:true
  },
  paidAmount: {
    type: Number,
    required: true,
  },
  dueAmount: {
    type: Number,
    default: null
  },
  isOnline: {
  type: Boolean,
  default: false
},
  paymentDate: {
    type: Date,
    default: Date.now,
  },
  txnId: {
  type: String,
  default: null
  },
  status: {
    type: String,
    enum: ["success", "failed"],
    default: "failed",
  },
}, {timestamps: true});

paymentHistorySchema.pre("save", function (next) {
  const total = this.amount || 0;
  const paid = this.paidAmount || 0;

  if (!this.isOnline) {
    // For offline payments
    this.status = "success";
    this.dueAmount = total - paid;
  } else {
    // For online payments
    if (this.status === "success") {
      this.paidAmount = total;
      this.dueAmount = 0;
    } else {
      this.paidAmount = 0;
      this.dueAmount = total;
    }
  }
  next();
});

export default mongoose.model("PaymentHistory", paymentHistorySchema);
