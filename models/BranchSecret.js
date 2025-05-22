import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const branchSecretSchema = new mongoose.Schema({
  branchUUID:  {
    type: String,
    required: true,
    unique: true,
  },
  razorpayKey: {
    type: String,
    required: true,
  },
  razorpaySecret: {
    type: String,
    required: true,
  },
  // You can later add other secrets like:
  // whatsappToken, smtpPassword, etc.
},  { timestamps: true });


export default mongoose.model('BranchSecret', branchSecretSchema);
