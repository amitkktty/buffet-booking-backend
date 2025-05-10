const mongoose = require("mongoose");
const { v4: uuidv4 } = require("uuid");

const slotSchema = new mongoose.Schema({
  time: String,             // e.g., "12:00 PM - 2:00 PM"
  totalTables: Number,
  availableTables: Number,
});

// BranchSchema with all admin panel fields
const branchSchema = new mongoose.Schema({
  branchUUID: {
    type: String,
    default: uuidv4,
    unique: true,
  },
  name: { type: String, required: true },               // Branch Name
  authorizedPerson: { type: String, required: true },   // Autho. Person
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

module.exports = mongoose.model("Branch", branchSchema);
