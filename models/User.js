import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
<<<<<<< HEAD
  name: String,
  email: { type: String, unique: true },
  password: String,
  role: { type: String, enum: ['super_admin', 'branch_admin'], default: 'branch_admin' },

  // UUID string reference instead of ObjectId
  branchUUID: { type: String, default: null, ref: 'Branch' },
=======
  name: {
    type: String,
    required: true,
    trim: true
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },

  password: {
    type: String,
    required: true
  },

  role: {
    type: String,
    required: true,
    enum: ['admin', 'restaurant', 'user'], 
    default:'user'
  },

  branchUUID: {
    type: String,
    default: null
  }

}, {
  timestamps: true
>>>>>>> ec69ad846480aca49f733a68b9755b78e0959c4b
});

const User = mongoose.model('User', userSchema);

export default User;

