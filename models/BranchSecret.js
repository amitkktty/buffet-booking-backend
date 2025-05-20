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
});

// Hash the password before saving
branchSecretSchema.pre("save", async function (next) {
  if (!this.isModified("razorpaySecret")) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.razorpaySecret = await bcrypt.hash(this.razorpaySecret, salt);
    next();
  } catch (err) {
    next(err);
  }
});

export default mongoose.model('BranchSecret', branchSecretSchema);
