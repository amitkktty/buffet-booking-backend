import mongoose from "mongoose";
import bcrypt from "bcryptjs";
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

userSchema.pre('save', async function (next) {
  if (!this.isModified('userPassword')) return next();

  try {
    const salt = await bcrypt.genSalt(10); 
    this.userPassword = await bcrypt.hash(this.userPassword, salt); 
    next();
  } catch (error) {
    next(error);
  }
});

const User = mongoose.model('User', userSchema);

export default User; 
