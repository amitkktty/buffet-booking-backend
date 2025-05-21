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
    },
    startTime: {
      type: Date,
      required: true,
    },
    endTime: {
      type: Date,
      required: true,
    },
    durationMinutes: {
      type: Number,
      default: null, // optional only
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
  { timestamps: true }
);

// Prevent overlapping slots for the same branch (optional)
slotSchema.index({ branchUUID: 1, startTime: 1, endTime: 1 }, { unique: true });

export default mongoose.model("Slot", slotSchema);
