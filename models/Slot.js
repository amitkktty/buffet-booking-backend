import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";

const slotSchema = new mongoose.Schema(
  {
    slotUUID: {
      type: String,
      default: () => uuidv4(),
      unique: true,

    },
    branchUUID: {
      type: String,
      required: true,
 
    },
    slotDate: {
      type: Date,
      required: true,

    },
    slotDate:{
      type: Date,
      required:true,
      index:true,
    },
    slotTime: {
      type: String,
      required: true,
      validate: {
        validator: function (v) {
          return /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/.test(
            v
          );
        },
        message: (props) =>
          `${props.value} is not a valid slotTime! Use format HH:mm-HH:mm`,
      },
    },
    durationMinutes: {
      type: Number,
      default: 60,
    },
    totalTables: {
      type: Number,
      validate: {
              validator: Number.isInteger,
              message: '{VALUE} is not an integer value'
               },
      required: true,
    },
    availableTables: {
     type: Number,
     validate: {
              validator: Number.isInteger,
              message: '{VALUE} is not an integer value'
               },
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    totalOnlineBookings: {
      type: Number,
      validate: {
              validator: Number.isInteger,
              message: '{VALUE} is not an integer value'
               },
      default: 0,
    },
    totalOfflineBookings: {
      type: Number,
      validate: {
              validator: Number.isInteger,
              message: '{VALUE} is not an integer value'
               },
      default: 0,
    },
  },
  { timestamps: true }
);

<<<<<<< HEAD
// Prevent duplicate slots for the same branch/time
slotSchema.index({ branchUUID: 1, slotDate: 1, slotTime: 1 }, { unique: true });
=======
// Update unique index to include slotDate for uniqueness per day
slotSchema.index(
  { branchUUID: 1, slotDate: 1, slotTime: 1 },
  { unique: true }
);
>>>>>>> e63f7fdf4d3617591f437f9a8cd36305201abd7e

function validateAndUpdateStatus(next) {
  const update = this.getUpdate();
  const data = update?.$set || update;

  const total = data.totalTables;
  const online = data.totalOnlineBookings;
  const offline = data.totalOfflineBookings;
  const available = data.availableTables;

  // Auto-update isActive based on bookings
  if (
    typeof total === "number" &&
    typeof online === "number" &&
    typeof offline === "number"
  ) {
    data.isActive = online + offline >= total ? false : true;
  }

  // Validate availableTables <= totalTables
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

slotSchema.pre("findOneAndUpdate", validateAndUpdateStatus);
slotSchema.pre("updateOne", validateAndUpdateStatus);
slotSchema.pre("updateMany", validateAndUpdateStatus);
slotSchema.pre("update", validateAndUpdateStatus);

slotSchema.pre("save", function (next) {
  if (this.availableTables > this.totalTables) {
    return next(new Error("Available tables cannot exceed total tables"));
  }

  // Auto mark inactive based on total bookings
  if (
    this.totalOnlineBookings + this.totalOfflineBookings >=
    this.totalTables
  ) {
    this.isActive = false;
  } else {
    this.isActive = true; // Optional
  }

  next();
});

export default mongoose.model("Slot", slotSchema);
