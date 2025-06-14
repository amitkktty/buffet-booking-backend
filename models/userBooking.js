import mongoose from "mongoose";
import generateUniqueId from "../utils/uniqueIdGenerator.js";

const bookingSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      default: () => generateUniqueId('SB'),
    },
    branchUUID: {
      type: String,
      default: "",   
    },
    slotUUID: {
      type: String,
      default: "",
    },
    slotUUID: {
      type: String,
      default: "",
    },
    transferBranchId: {
      type: String,
      default: "",
    },
    timeSlot: {
      type: String,
      default: "",
    },
    transferSlotId: {
      type: String,
      default: "",
    },
    name: {
      type: String,
      required: true,
      default: "",
    },
    phone: {
      type: String,
      required: true,
      default: "",
    },
    email: {
      type: String,
      default: "",
    },
    userId: {
      type: String,
      required: true,
      default: "",
    },
    location: {
      type: String,
      default: "",
    },
    bookingPurpose: {
      type: String,
      default: "",
    },
    adult: {
      type: Number,
      default: 0,
    },
    child: {
      type: Number,
      default: 0,
    },
    bookingDate: {
      type: Date,
      default: "",
    },

    bookDate: {
      type: Date,
      default: Date.now,
    },
    remark: {
      type: String,
      default: "",
    },
    friendId: {
      type: String,
      default: ""
    },
    isOnline: {
      type: Boolean,
      default: true,
    },
    bookingStatus: {
      type: String,
      enum: ["confirmed", "pending", "rejected", "transfer requested"],
      default: "pending",
    },
    payments: [],

    isInfoCompleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Booking", bookingSchema);

// bookingSchema.pre("save", function (next) {
//   const requiredFields = [
//     this.name,
//     this.phone,
//     // this.email,
//     // this.bookingPurpose,
//     this.bookingDate,
//     this.adult,
//     this.timeSlot,
//     this.branchUUID,
//     this.userId,
//     this.payments[0],
//   ];

//   const allFilled = requiredFields.every((field) => {
//     if (typeof field === "string") {
//       return field.trim() !== "";
//     }
//     return field !== null && field !== undefined;
//   });

//   this.isInfoCompleted = allFilled;
//   next();
// });
