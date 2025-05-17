import Slot from "../models/Slot.js";
import Branch from "../models/Branch.js"; 

// Create a new slot for a branch
export const createSlot = async (req, res) => {
  try {
    const {
      branchUUID,
      slotTime,
      durationMinutes,
      totalTables,
      availableTables,
    } = req.body;

    // Basic validation
    if (!branchUUID || !slotTime || totalTables == null || availableTables == null) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // Validate table counts
    if (availableTables > totalTables) {
      return res.status(400).json({
        message: "Available tables cannot exceed total tables",
      });
    }

    // Fetch branch info
    const branch = await Branch.findOne({ branchUUID });
    if (!branch) {
      return res.status(404).json({ message: "Branch not found" });
    }

    const newSlot = new Slot({
      branchUUID,
      branchName: branch.name,
      branchAddress: branch.address,
      slotTime: slotTime,
      durationMinutes: durationMinutes || 90,
      totalTables,
      availableTables,
    });

    await newSlot.save();

    res.status(201).json({
      message: "Slot created successfully",
      slot: newSlot,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Slot for this time already exists in branch",
      });
    }
    res.status(500).json({ message: "Error creating slot", error });
  }
};

// Get all slots for a branch (optionally filtered by date range)
export const getSlotsByBranch = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const { startDate, endDate } = req.query; // Optional date filters

    let filter = { branchUUID };
    if (startDate && endDate) {
      filter.slotTime = {
        $gte: new Date(startDate),
        $lt: new Date(endDate),
      };
    }

    const slots = await Slot.find(filter).sort({ slotTime: 1 });
    res.json(slots);
  } catch (error) {
    res.status(500).json({ message: "Error fetching slots", error });
  }
};

// Get a single slot by slotUUID (and branchUUID for safety)
export const getSlotById = async (req, res) => {
  try {
    const { slotUUID } = req.params;
    // const { branchUUID } = req.query; // for extra validation

    const slot = await Slot.findOne({ slotUUID });
    if (!slot) return res.status(404).json({ message: "Slot not found" });

    res.json({
      status: "success",
      "data": slot}
    );
  } catch (error) {
    res.status(500).json({ message: "Error fetching slot", error });
  }
};

// Update a single slot by slotUUID
export const updateSlot = async (req, res) => {
  try {
    const { slotUUID } = req.params;
    const updateData = { ...req.body };
    delete updateData.slotUUID;  // protect primary key
  

    const updatedSlot = await Slot.findOneAndUpdate(
      { slotUUID },
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedSlot) return res.status(404).json({ message: "Slot not found" });

    res.json(updatedSlot);
  } catch (error) {
    // Duplicate slotTime error
    if (error.code === 11000) {
      return res.status(409).json({ message: "Slot time conflict for this branch" });
    }
    res.status(500).json({ message: "Error updating slot", error });
  }
};

// Bulk update slots for a branch (e.g., set isActive=false on all slots)
export const bulkUpdateSlots = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const updateData = req.body;

    if (!branchUUID) {
      return res.status(400).json({ message: "branchUUID is required" });
    }

    const result = await Slot.updateMany({ branchUUID }, updateData);
    res.json({ message: `Updated ${result.modifiedCount} slots` });
  } catch (error) {
    res.status(500).json({ message: "Error bulk updating slots", error });
  }
};

// Delete a slot by slotUUID (optional)
export const deleteSlot = async (req, res) => {
  try {
    const { slotUUID } = req.params;

    const deleted = await Slot.findOneAndDelete({ slotUUID });
    if (!deleted) return res.status(404).json({ message: "Slot not found" });

    res.json({ message: "Slot deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting slot", error });
  }
};
