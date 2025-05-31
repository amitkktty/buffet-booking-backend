import Slot from "../models/Slot.js";
import Branch from "../models/Branch.js";

// Create new slots for a branch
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

    const rangeRegex = /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/;

    for (const slot of slots) {
      const {
        slotTime,
        durationMinutes = 90,
        totalTables,
        availableTables,
        isActive = true,
      } = slot;

      if (!slotTime || totalTables == null || availableTables == null) {
        console.warn("Skipping slot: Missing required fields", slot);
        continue;
      }

      const total = Number(totalTables);
      const available = Number(availableTables);

      if (isNaN(total) || isNaN(available)) {
        console.warn("Skipping slot: Invalid number format", slot);
        continue;
      }

      if (available > total) {
        console.warn("Skipping slot: Available tables exceed total", slot);
        continue;
      }

      if (!rangeRegex.test(slotTime)) {
        console.warn("Skipping slot: Invalid time format", slot);
        continue;
      }

      const [, sh, sm, eh, em] = slotTime.match(rangeRegex).map(Number);
      const start = sh * 60 + sm;
      const end = eh * 60 + em;
      if (end <= start) {
        console.warn("Skipping slot: End time not greater than start time", slot);
        continue;
      }

      slotsToInsert.push({
        branchUUID,
        slotTime,
        durationMinutes,
        totalTables: total,
        availableTables: available,
        isActive,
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

// Get all slots for a branch
export const getSlotsByBranch = async (req, res) => { 
  try {
    const { branchUUID } = req.params;
    const filter = { branchUUID };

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

    const rangeRegex = /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/;

    if (updateData.slotTime) {
      if (!rangeRegex.test(updateData.slotTime)) {
        return res.status(400).json({
          status: "error",
          message: "slotTime must be in HH:mm-HH:mm 24h format",
        });
      }

      const [_, sh, sm, eh, em] = updateData.slotTime.match(rangeRegex).map(Number);
      const start = sh * 60 + sm;
      const end = eh * 60 + em;

      if (end <= start) {
        return res.status(400).json({
          status: "error",
          message: "slotTime end must be after start",
        });
      }
    }

    const currentSlot = await Slot.findOne({ slotUUID });
    if (!currentSlot) {
      return res.status(404).json({
        status: "error",
        message: "Slot not found",
      });
    }

    const totalTables =
      updateData.totalTables !== undefined
        ? updateData.totalTables
        : currentSlot.totalTables;

    const availableTables =
      updateData.availableTables !== undefined
        ? updateData.availableTables
        : currentSlot.availableTables;

    if (availableTables > totalTables) {
      return res.status(400).json({
        status: "error",
        message: "Available tables cannot exceed total tables",
      });
    }

    const updatedSlot = await Slot.findOneAndUpdate(
      { slotUUID },
      updateData,
      {
        new: true,
        runValidators: true,
      }
    );

    return res.json({
      status: "success",
      message: "Slot updated successfully",
      data: updatedSlot,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        status: "error",
        message: "Duplicate slotTime for this branch (conflict)",
      });
    }

    res.status(500).json({
      status: "error",
      message: "Error updating slot",
      data: error.message || error,
    });
  }
};

export const getSlotsByBranchByDate = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const { date } = req.query;

    if (!branchUUID) {
      return res.status(400).json({ error: "branchUUID is required" });
    }

    // Validate and normalize date
    if (date && isNaN(Date.parse(date))) {
      return res.status(400).json({ error: "Invalid date format" });
    }

    const targetDate = date ? new Date(date) : new Date();
    targetDate.setHours(0, 0, 0, 0);

    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const slots = await Slot.find({
      branchUUID,
      slotDate: {
        $gte: targetDate,
        $lte: endOfDay,
      },
    }).sort({ slotTime: 1 });

    return res.status(200).json({ slots });
  } catch (err) {
    console.error("Error fetching slots:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};


// Bulk update slots for a branch
export const bulkUpdateSlots = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const updateData = req.body;

       if ('slotTime' in updateData) {
      return res.status(400).json({
        status: 'error',
        message: 'Bulk update of slotTime is not allowed due to uniqueness constraints. Update slotTime individually.',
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

export const slotBasicDetailsByBranchId = async (req, res) => {
  const { branchUUID } = req.params;

  try {
    const slots = await Slot.find(
      { branchUUID, isActive: true }
    );

    res.status(200).json({ success: true, data: slots });
  } catch (error) {
    console.error("Error fetching slots:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

