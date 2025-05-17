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
      validate: {
        validator: function (value) {
          // When saving, `this` refers to the document
          return value <= this.totalTables;
        },
        message: "Available tables cannot exceed total tables",
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Prevent duplicate slots for the same branch/time
slotSchema.index({ branchUUID: 1, slotTime: 1 }, { unique: true });

/**
 * Middleware: Validate availableTables <= totalTables on updates
 */
function validateAvailableVsTotal(next) {
  const update = this.getUpdate();

  // Use `$set` if present, else root-level
  const data = update.$set || update;

  const total = data.totalTables;
  const available = data.availableTables;

  // Only check if both are being updated
  if (typeof total === "number" && typeof available === "number") {
    if (available > total) {
      return next(new Error("Available tables cannot exceed total tables"));
    }
  }

  // If only availableTables is being updated, get current totalTables
  if (typeof available === "number" && typeof total !== "number") {
    this.model.findOne(this.getQuery()).then((doc) => {
      if (!doc) return next(); // Skip if document doesn't exist
      if (available > doc.totalTables) {
        return next(new Error("Available tables cannot exceed total tables"));
      }
      return next();
    }).catch(err => next(err));
    return; // prevent fallthrough
  }

  next();
}

// Apply middleware on update operations
slotSchema.pre("findOneAndUpdate", validateAvailableVsTotal);
slotSchema.pre("updateOne", validateAvailableVsTotal);
slotSchema.pre("updateMany", validateAvailableVsTotal); // optional
slotSchema.pre("update", validateAvailableVsTotal);     // legacy
slotSchema.pre("save", function (next) {
  if (this.availableTables > this.totalTables) {
    return next(new Error("Available tables cannot exceed total tables"));
  }
  next();
});

export default mongoose.model("Slot", slotSchema);
