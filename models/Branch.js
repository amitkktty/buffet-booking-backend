import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";

// Slot schema — represents individual time slots for booking
const slotSchema = new mongoose.Schema({
  branchUUID: {
    type: String,
    required: true,
  },
  date: { type: Date, required: true }, // e.g., 2025-05-15
  time: { type: String, required: true }, // e.g., "12:00 PM - 2:00 PM"
  totalTables: { type: Number, required: true },
  availableTables: { type: Number, required: true },
});

// Branch schema — admin panel data and slots
const branchSchema = new mongoose.Schema({
  branchUUID: {
    type: String,
    default: () => uuidv4(),
    unique: true,
    index: true,
  },
  name: { type: String, required: true, trim: true }, // Branch Name
  authorizedPerson: { type: String, required: true, trim: true }, // Manager or Owner
  address: { type: String, required: true, trim: true },
  locality: { type: String, trim: true },
  city: { type: String, trim: true },
  state: { type: String, trim: true },
  pin: { type: String, trim: true },
  contact: { type: String, trim: true },
  email: {
    type: String,
    required: true,
    unique: true,
    index: true,
    trim: true,
    validate: {
      validator: function (v) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
      },
      message: (props) => `${props.value} is not a valid email!`,
    },
  },
  password: { type: String, required: true }, // Will be hashed before saving
  mapLink: { type: String, trim: true }, 
  isActive: { type: Boolean, default: true }, 
  slots: [slotSchema], // Array of slot objects
});

// Hash the password before saving
branchSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Clean up API responses
branchSchema.set("toJSON", {
  transform: function (doc, ret) {
    // ret.id = ret._id;
    // delete ret._id;
    delete ret.__v;
    delete ret.password;
    return ret;
  }
});

export default mongoose.model("Branch", branchSchema);
