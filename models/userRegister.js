import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";

const userModelSchema = new mongoose.Schema({
  id: {
    type: String,
    default: () => `SU-${uuidv4()}`,
  },
  photo:{
    String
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
    // required:true,
    // unique: true
  },
  address: { 
    type: String
  },
  password: {
    type: String,
    // required: true,
  },
  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user",
  },
});

const UserModel = mongoose.model("UserModel", userModelSchema);
export default UserModel;