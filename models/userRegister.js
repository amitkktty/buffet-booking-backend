import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";

const userModelSchema = new mongoose.Schema({
  id: {
    type: String,
    default: () => `SU-${uuidv4()}`,
  },
<<<<<<< HEAD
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
=======
  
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
>>>>>>> 012411798fd58bf0aa7a34bc3e16550111270667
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