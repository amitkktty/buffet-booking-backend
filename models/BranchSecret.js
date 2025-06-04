import mongoose from 'mongoose';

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

// Clean up API responses
branchSecretSchema.set("toJSON", {
  transform: function (doc, ret) {
    // ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});
export default mongoose.model('BranchSecret', branchSecretSchema);
