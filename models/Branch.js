import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import generateUniqueId from "../utils/uniqueIdGenerator.js";

// Branch schema — admin panel data and slots
const branchSchema = new mongoose.Schema(
  {
    branchUUID: {
      type: String,
      default: () => generateUniqueId("SBH"),
      unique: true,
      index: true,
    },
    name: { type: String, required: true, trim: true }, // Branch Name
    authorizedPerson: { type: String, required: true, trim: true }, // Manager or Owner
    address: { type: String, required: true, trim: true },
    locality: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pin: { type: String, required: true, trim: true },
    contact: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      validate: {
        validator: function (v) {
          return /^[6-9]\d{9}$/.test(v); // or your desired pattern
        },
        message: (props) => `${props.value} is not a valid mobile number!`,
      },
    },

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
    role: {
      type: String,
      default: "branch",
      immutable: true,
    },
    displayPhoto: {
      type: String, // this will store the file path or URL
      default: "", // optional: empty string if no photo uploaded
    },
    mapLink: { type: String, trim: true, required: true },
    isActive: { type: Boolean, default: true },
    verificationCode: {
      type: String,
    },
    verificationCodeExpire: {
      type: Date,
    },
  },
  { timestamps: true }
);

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
    delete ret._id;
    delete ret.__v;
    delete ret.password;
    return ret;
  },
});

branchSchema.set("toObject", {
  transform: function (doc, ret) {
    delete ret._id;
    delete ret.__v;
    delete ret.password;
    return ret;
  },
});

export default mongoose.model("Branch", branchSchema);
