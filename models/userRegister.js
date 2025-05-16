import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";

const userModelSchema = new mongoose.Schema({
  id: {
    type: String,
    default: () => `User-${uuidv4()}`,
  },
  
  name: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true,
    unique: true
   
  },
  email: { 
    type: String
  },
  address: { 
    type: String
  },
  password: {
    type: String,
   
  },
  resetCode: {
    type: String,
    default: null,
  },
  resetCodeExpire: {
    type: Date,
    default: null,
  },
  
  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user",
  },
  });

const UserModel = mongoose.model("UserModel", userModelSchema);
export default UserModel;
