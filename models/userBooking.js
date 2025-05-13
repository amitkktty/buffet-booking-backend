// models/Booking.js
import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";

const bookingSchema = new mongoose.Schema({
  id: {
    type: String,
    default: () => `SB-${uuidv4()}`, // Prevent static value at compile time
  },

  socketId: String,

  // Using branchUUID instead of ObjectId reference
  branchUUID: {
    type: String,
    required: true,
  },

  fullName: {
    type: String,
    required: true,
  },

  phone: {
    type: String,
    required: true,
  },

  email: String,
  location: String,
  bookingPurpose: String,
  adult: Number,
  child: Number,

  bookingDate: Date,
  timeSlot: String,

  bookDate: {
    type: Date,
    default: Date.now,
  },

  otp: String,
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

  isBookingConfirmed: {
    type: Boolean,
    default: false,
  },

  isInfoCompleted: {
    type: Boolean,
    default: false,
  },
});

// 🔁 Auto-calculate dueAmount for offline payments
bookingSchema.pre("save", function (next) {
  if (!this.isOnline) {
    const total = this.payment.amount || 0;
    const paid = this.payment.paidAmount || 0;
    this.payment.dueAmount = total - paid;
  } else {
    this.payment.paidAmount = 0;
  }
  next();
});

// ✅ Auto-check if all required info is completed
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
