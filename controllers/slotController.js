import Slot from "../models/Slot.js";
import Branch from "../models/Branch.js";

// Create a new slot for a branch
export const createSlot = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const slots = req.body.slots || [req.body];

    const branch = await Branch.findOne({ branchUUID });
    if (!branch) {
      return res.status(404).json({ message: "Branch not found" });
    }

    const slotsToInsert = [];
    const skipped = [];

    for (const slot of slots) {
      const {
        slotTime,
        durationMinutes = 90,
        totalTables,
        availableTables,
      } = slot;

      if (!slotTime || totalTables == null || availableTables == null) {
        skipped.push({ ...slot, reason: "Missing required fields" });
        continue;
      }

      if (Number(availableTables) > Number(totalTables)) {
        skipped.push({ ...slot, reason: "availableTables > totalTables" });
        continue;
      }

      slotsToInsert.push({
        branchUUID,
        slotTime,
        durationMinutes,
        totalTables: Number(totalTables),
        availableTables: Number(availableTables),
      });
    }

    if (slotsToInsert.length === 0) {
      return res
        .status(400)
        .json({ message: "No valid slots to insert", skipped });
    }

    let inserted = [];
    let duplicates = [];

    try {
      inserted = await Slot.insertMany(slotsToInsert, { ordered: false });
    } catch (error) {
      if (error.code === 11000 || error.writeErrors) {
        inserted = error.result?.insertedDocs || [];
        duplicates =
          error.writeErrors?.map((e) => ({
            slotTime: e.err.op.slotTime,
            branchUUID: e.err.op.branchUUID,
            reason: "Duplicate slotTime for this branch",
          })) || [];
      } else {
        throw error;
      }
    }

    return res.status(207).json({
      message: `Inserted ${inserted.length} slot(s), some skipped`,
      slots: inserted,
      skipped,
      duplicates,
    });
  } catch (error) {
    console.error("Slot creation error:", error);
    res.status(500).json({ message: "Error creating slots", error });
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
      data: slot,
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching slot", error });
  }
};

// Update a single slot by slotUUID
export const updateSlot = async (req, res) => {
  try {
    const { slotUUID } = req.params;
    const updateData = { ...req.body };
    delete updateData.slotUUID; // protect primary key

    const updatedSlot = await Slot.findOneAndUpdate({ slotUUID }, updateData, {
      new: true,
      runValidators: true,
    });

    if (!updatedSlot)
      return res.status(404).json({ message: "Slot not found" });

    res.json(updatedSlot);
  } catch (error) {
    // Duplicate slotTime error
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ message: "Slot time conflict for this branch" });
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
