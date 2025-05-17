import Slot from "../models/Slot.js";
import Branch from "../models/Branch.js";

// Create a new slot for a branch
export const createSlot = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const slots = req.body.slots || [req.body];

    const branch = await Branch.findOne({ branchUUID });
    if (!branch) {
      return res.status(404).json({
        status: "error",
        message: "Branch not found",
      });
    }

    const slotsToInsert = [];

    for (const slot of slots) {
      const {
        slotTime,
        durationMinutes = 90,
        totalTables,
        availableTables,
      } = slot;

      if (!slotTime || totalTables == null || availableTables == null) {
        continue;
      }

      if (availableTables > totalTables) {
        continue;
      }

      slotsToInsert.push({
        branchUUID,
        slotTime,
        durationMinutes,
        totalTables,
        availableTables,
      });
    }

    if (slotsToInsert.length === 0) {
      return res.status(400).json({
        status: "error",
        message: "No valid slots to insert",
      });
    }

    const inserted = await Slot.insertMany(slotsToInsert, { ordered: false });

    return res.status(201).json({
      status: "success",
      message: `Inserted ${inserted.length} slot(s) successfully`,
      data: inserted,
    });
  } catch (error) {
    if (error.code === 11000 || error.writeErrors) {
      const insertedCount = error.result?.nInserted || 0;
      const duplicates = error.writeErrors?.map((e) => e.err.op.slotTime);
      return res.status(207).json({
        status: "error",
        message: `Partial success. ${insertedCount} slot(s) inserted. Duplicates skipped.`,
        data: { duplicates },
      });
    }

    res.status(500).json({
      status: "error",
      message: "Error creating slots",
      data: error,
    });
  }
};

// Get all slots for a branch (optionally filtered by date range)
export const getSlotsByBranch = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const { startDate, endDate } = req.query;

    const filter = { branchUUID };

    if (startDate && endDate) {
      filter.slotTime = {
        $gte: new Date(startDate),
        $lt: new Date(endDate),
      };
    }

    const slots = await Slot.find(filter).sort({ slotTime: 1 });

    return res.json({
      status: "success",
      message: "Slots fetched successfully",
      data: slots,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error fetching slots",
      data: error,
    });
  }
};

// Get a single slot by slotUUID
export const getSlotById = async (req, res) => {
  try {
    const { slotUUID } = req.params;

    const slot = await Slot.findOne({ slotUUID });
    if (!slot) {
      return res.status(404).json({
        status: "error",
        message: "Slot not found",
      });
    }

    return res.json({
      status: "success",
      message: "Slot fetched successfully",
      data: slot,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error fetching slot",
      data: error,
    });
  }
};

// Update a single slot by slotUUID
export const updateSlot = async (req, res) => {
  try {
    const { slotUUID } = req.params;
    const updateData = { ...req.body };
    delete updateData.slotUUID;

    const updatedSlot = await Slot.findOneAndUpdate(
      { slotUUID },
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedSlot) {
      return res.status(404).json({
        status: "error",
        message: "Slot not found",
      });
    }

    return res.json({
      status: "success",
      message: "Slot updated successfully",
      data: updatedSlot,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        status: "error",
        message: "Slot time conflict for this branch",
      });
    }

    res.status(500).json({
      status: "error",
      message: "Error updating slot",
      data: error.message || error,
    });
  }
};

// Bulk update slots for a branch
export const bulkUpdateSlots = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const updateData = req.body;

    if (!branchUUID) {
      return res.status(400).json({
        status: "error",
        message: "branchUUID is required",
      });
    }

    const result = await Slot.updateMany({ branchUUID }, updateData, {
      runValidators: true,
    });

    return res.json({
      status: "success",
      message: `Updated ${result.modifiedCount} slot(s)`,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error bulk updating slots",
      data: error,
    });
  }
};

// Delete a slot by slotUUID
export const deleteSlot = async (req, res) => {
  try {
    const { slotUUID } = req.params;

    const deleted = await Slot.findOneAndDelete({ slotUUID });

    if (!deleted) {
      return res.status(404).json({
        status: "error",
        message: "Slot not found",
      });
    }

    return res.json({
      status: "success",
      message: "Slot deleted successfully",
      data: deleted,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error deleting slot",
      data: error,
    });
  }
};
