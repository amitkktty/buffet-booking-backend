import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";


const userSchema = new mongoose.Schema({
   id: {
    type: String,
    default: `User-${uuidv4()}`,
  },
  userPhoto: {
    type: String
  },
  userName: {
    type: String,
    required: true
  },
  userPhone: {
    type: String,
    required: true
  },
  userEmail: {
    type: String
  },
  userAddress: {
    type: String
  },
  userPassword: {
    type: String
  },
});

const User = mongoose.model('User', userSchema);

export default User; 
