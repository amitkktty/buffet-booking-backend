import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";

const userSchema = new mongoose.Schema({
  id: {
    type: String,
    default: () => `User-${uuidv4()}`,
  },
  userPhoto: String,
  userName: {
    type: String,
    required: true,
  },
  userPhone: {
    type: String,
    required: true,
    unique: true,
  },
  userEmail: { 
    type: String,
    required:true,
    unique: true
  },
  userAddress: { 
    type: String
  },
  userPassword: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user",
  },
});

const User = mongoose.model("User", userSchema);
export default User;
