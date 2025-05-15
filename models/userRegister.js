import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";

const userModelSchema = new mongoose.Schema({
  id: {
    type: String,
    default: () => `User-${uuidv4()}`,
     minlength: 5
  },
  photo: {
    String
  },
  name: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true,
    unique: true,
    minlength: 10 
  },
  email: { 
    type: String
  },
  address: { 
    type: String
  },
  password: {
    type: String,
    minlength: 8
  },
newPassword: {
  type: String,
  minlength: 3 
},
  resetCode: {
   type: Number
  },
resetCodeExpire: {
  type: Date
},
role: {
  type: String,
  enum: ["user", "admin"],
  default: "user",
  },
});

const UserModel = mongoose.model("UserModel", userModelSchema);
export default UserModel;
