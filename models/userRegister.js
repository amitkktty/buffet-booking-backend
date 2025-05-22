import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";

const userModelSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      default: () => `SU-${uuidv4()}`,
    },

    name: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
    },
    email: {
      type: String,
    },
    address: {
      type: String,
    },
    password: {
      type: String,
    },
    verificationCode: {
      type: String,
    },
    verificationCodeExpire: {
      type: Date,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    state: {
      type: String,
    },
    district: {
      type: String,
    },
    pin: {
      type: String,
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
  },
  { timestamps: true }
);

const UserModel = mongoose.model("UserModel", userModelSchema);
export default UserModel;
