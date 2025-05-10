import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  role: { type: String, enum: ['super_admin', 'branch_admin'], default: 'branch_admin' },

  // Change from ObjectId to String for branchUUID
  branchUUID: { type: String, default: null, ref: 'Branch' }, 
});

const User = mongoose.model('User', userSchema);

export default User; 
