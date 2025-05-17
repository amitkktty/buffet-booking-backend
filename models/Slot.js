import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";

const slotSchema = new mongoose.Schema(
  {
    slotUUID: {
      type: String,
      default: uuidv4,
      unique: true,
      index: true,
    },
    branchUUID: {
      type: String,
      required: true,
      index: true,
      // Optional: make it a reference if you want to populate
      // ref: "Branch"
    },
    slotTime: {
      type: String,
      required: true,
      index: true,
    },
    durationMinutes: {
      type: Number,
      default: 60,
    },
    totalTables: {
      type: Number,
      required: true,
    },
    availableTables: {
      type: Number,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true } // Adds createdAt and updatedAt
);

// Prevent duplicate slots for the same branch/time
slotSchema.index({ branchUUID: 1, slotTime: 1 }, { unique: true });

export default mongoose.model("Slot", slotSchema);
