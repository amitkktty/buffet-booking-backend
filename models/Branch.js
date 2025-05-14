import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const slotSchema = new mongoose.Schema({
  branchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true },
  date: { type: Date, required: true },                      // Specific day
  time: { type: String, required: true },                    // "12:00 PM - 2:00 PM"
  totalTables: { type: Number, required: true },
  availableTables: { type: Number, required: true },
});

// BranchSchema with all admin panel fields
const branchSchema = new mongoose.Schema({
  branchUUID: {
    type: String,
    default: uuidv4,
    unique: true,
  },
  name: { type: String, required: true },               // Branch Name
  authorizedPerson: { type: String, required: true },   // Authorized Person
  address: { type: String, required: true },
  locality: String,
  city: String,
  state: String,
  pin: String,
  contact: String,
  email: String,
  password: String,             // If needed, hash it before save
  mapLink: String,
  slots: [slotSchema],          // Array of time slots

  });

export default mongoose.model('Branch', branchSchema); // Use ES6 export
