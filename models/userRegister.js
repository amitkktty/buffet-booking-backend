import mongoose from "mongoose";
import generateUniqueId from "../utils/uniqueIdGenerator.js";

const userModelSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      default: () => generateUniqueId("SU"),
    },
    photo: {
      type: String,
      default: "",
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
      default: "",
    },
    address: {
      type: String,
      default: "",
    },
    state: {
      type: String,
      default: "",
    },
    district: {
      type: String,
      default: "",
    },
    country: {
      type: String,
      default: "",
    },
    pin: {
      type: String,
      default: "",
    },
    password: {
      type: String,
      default: "",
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
