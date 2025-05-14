// models/Booking.js
import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";

const bookingSchema = new mongoose.Schema({
  id: {
    type: String,
    default: () => `SB-${uuidv4()}`,
  },
  socketId: String,
  branchUUID: {
<<<<<<< HEAD
    type: String,
    required: true,
  }, 
=======
    type: String
  },
>>>>>>> ec69ad846480aca49f733a68b9755b78e0959c4b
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

// 🔁 Auto-calculate dueAmount and paidAmount logic
bookingSchema.pre("save", function (next) {
  const total = this.payment.amount || 0;
  const paid = this.payment.paidAmount || 0;

  if (!this.isOnline) {
    this.payment.status = "success";
    this.payment.dueAmount = total - paid;
  } else {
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
