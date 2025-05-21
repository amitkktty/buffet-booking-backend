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
    type:Number,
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
});

paymentHistorySchema.pre("save", function (next) {
  const total = this.payment.amount || 0;
  const paid = this.payment.paidAmount || 0;

  if (!this.isOnline) {
    // For offline payments
    this.payment.status = "success";
    this.payment.dueAmount = total - paid;
  } else {
    // For online payments
    if (this.payment.status === "success") {
      this.payment.paidAmount = total;
      this.payment.dueAmount = 0;
    } else {
      this.payment.paidAmount = 0;
      this.payment.dueAmount = total;
    }
  }
  next();
});

export default mongoose.model("PaymentHistory", paymentHistorySchema);
