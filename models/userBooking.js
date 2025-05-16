import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";

const bookingSchema = new mongoose.Schema ({
  id: {
    type: String,
    default: () => `SB-${uuidv4()}`,
  },
<<<<<<< HEAD
  socketId: String,
  branchUUID: {
=======
  socketId: { 
    type: String
  },
  branchUUID: {
    type: String
  },
  transferBrachId: {
>>>>>>> 012411798fd58bf0aa7a34bc3e16550111270667
    type: String
  },
  fullName: {
    type: String,
    required: true,
  },
  phone: {
    type: String,
    required: true,
  },
  email: {
    type: String 
  },
  location:{
    type: String 
  },
  bookingPurpose:{ 
    type: String 
  },
  adult: { 
    type: Number
  },
  child:{ 
    type: Number 
  },
  bookingDate: { 
    type: Date
  },
  timeSlot: { 
    type: String
  },
  bookDate: {
    type: Date,
    default: Date.now,
  },
  otp: {
    type: String
  },
  otpVerified: {
    type: Boolean,
    default: false,
  },
 
  isOnline: {
    type: Boolean,
    required: true,
    default: false,
  },
  payment: {
    amount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["pending", "success", "failed"],
      default: "pending",
    },
    txnId: {
      type: String,
      required: function () {
        return this.isOnline;
      },
      default: null,
    },
    razorpay_order_id: {
      type: String,
    },
    razorpay_payment_id: {
      type: String,
    },
    paidAmount: {
      type: Number,
      required: function () {
        return !this.isOnline;
      },
      default: 0,
    },
    dueAmount: {
      type: Number,
      default: 0,
    },
  },
  bookingStatus: {
   type: String,
    enum: ["confirmed", "pending", "rejected", "transfer requested"],
      default: "pending",
  },
  isInfoCompleted: {
    type: Boolean,
    default: false,
  },
});
bookingSchema.pre("save", function (next) {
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

bookingSchema.pre("save", function (next) {
  const requiredFields = [
    this.fullName,
    this.phone,
    this.email,
    this.bookingPurpose,
    this.bookingDate,
    this.adult,
    this.otpVerified,
    this.timeSlot,
    this.payment.amount,
    this.branchUUID,
  ];

  const allFilled = requiredFields.every((field) => {
    if (typeof field === "string") {
      return field.trim() !== "";
    }
    return field !== null && field !== undefined;
  });

  this.isInfoCompleted = allFilled;
  next();
});

export default mongoose.model("Booking", bookingSchema);
