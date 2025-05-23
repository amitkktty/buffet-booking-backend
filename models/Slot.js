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
      validate: {
        validator: function (v) {
          return /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/.test(v);
        },
        message: (props) => `${props.value} is not a valid slotTime! Use format HH:mm-HH:mm`,
      }},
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
  { timestamps: true }
);

// Prevent duplicate slots for the same branch/time
slotSchema.index({ branchUUID: 1, slotTime: 1 }, { unique: true });

function validateAvailableVsTotal(next) {
  const update = this.getUpdate();
  const data = update.$set || update;

  const total = data.totalTables;
  const available = data.availableTables;

  if (typeof total === "number" && typeof available === "number") {
    if (available > total) {
      return next(new Error("Available tables cannot exceed total tables"));
    }
  }

  if (typeof available === "number" && typeof total !== "number") {
    this.model
      .findOne(this.getQuery())
      .then((doc) => {
        if (!doc) return next();
        if (available > doc.totalTables) {
          return next(new Error("Available tables cannot exceed total tables"));
        }
        return next();
      })
      .catch((err) => next(err));
    return;
  }

  next();
}

slotSchema.pre("findOneAndUpdate", validateAvailableVsTotal);
slotSchema.pre("updateOne", validateAvailableVsTotal);
slotSchema.pre("updateMany", validateAvailableVsTotal);
slotSchema.pre("update", validateAvailableVsTotal);
slotSchema.pre("save", function (next) {
  if (this.availableTables > this.totalTables) {
    return next(new Error("Available tables cannot exceed total tables"));
  }
  next();
});

export default mongoose.model("Slot", slotSchema);
