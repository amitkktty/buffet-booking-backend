import Slot from "../models/Slot.js";
import Branch from "../models/Branch.js";
import { parseSlotTimes } from "../utils/parseSlotTimes.js";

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
      const { totalTables, availableTables } = slot;

      const { startTime, endTime } = parseSlotTimes(slot);
      if (!startTime || !endTime) {
        skipped.push({ ...slot, reason: "Invalid or missing startTime/endTime" });
        continue;
      }

      if (totalTables == null || availableTables == null) {
        skipped.push({ ...slot, reason: "Missing totalTables or availableTables" });
        continue;
      }

      if (Number(availableTables) > Number(totalTables)) {
        skipped.push({ ...slot, reason: "availableTables > totalTables" });
        continue;
      }

      const overlap = await Slot.findOne({
        branchUUID,
        startTime: { $lt: endTime },
        endTime: { $gt: startTime },
      });

      if (overlap) {
        skipped.push({ ...slot, reason: "Overlapping slot exists for this branch" });
        continue;
      }

      slotsToInsert.push({
        branchUUID,
        startTime,
        endTime,
        totalTables: Number(totalTables),
        availableTables: Number(availableTables),
      });
    }

    if (slotsToInsert.length === 0) {
      return res.status(400).json({ message: "No valid slots to insert", skipped });
    }

    const inserted = await Slot.insertMany(slotsToInsert);

    return res.status(201).json({
      message: `Inserted ${inserted.length} slot(s)`,
      slots: inserted,
      skipped,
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
      filter.startTime = {
        $gte: new Date(startDate),
        $lt: new Date(endDate),
      };
    }

    const slots = await Slot.find(filter).sort({ startTime: 1 });
    res.json(slots);
  } catch (error) {
    res.status(500).json({ message: "Error fetching slots", error });
  }
};

// Get a single slot by slotUUID
export const getSlotById = async (req, res) => {
  try {
    const { slotUUID } = req.params;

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
    delete updateData.slotUUID;

    const existingSlot = await Slot.findOne({ slotUUID });
    if (!existingSlot) {
      return res.status(404).json({ message: "Slot not found" });
    }

    const { startTime, endTime } = parseSlotTimes(updateData);
    if (!startTime || !endTime) {
      return res.status(400).json({ message: "Invalid startTime or endTime" });
    }

    // Check for overlaps with other slots
    const overlap = await Slot.findOne({
      branchUUID: existingSlot.branchUUID,
      slotUUID: { $ne: slotUUID },
      startTime: { $lt: endTime },
      endTime: { $gt: startTime },
    });

    if (overlap) {
      return res.status(409).json({ message: "Updated slot would overlap with existing slot" });
    }

    const updatedSlot = await Slot.findOneAndUpdate(
      { slotUUID },
      { ...updateData, startTime, endTime },
      { new: true, runValidators: true }
    );

    res.json(updatedSlot);
  } catch (error) {
    res.status(500).json({ message: "Error updating slot", error });
  }
};


// Bulk update slots for a branch
export const bulkUpdateSlots = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const updates = req.body.slots || [];

    if (!branchUUID || !Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({ message: "Invalid input for bulk update" });
    }

    const updated = [];
    const skipped = [];

    for (const update of updates) {
      const { slotUUID } = update;
      if (!slotUUID) {
        skipped.push({ ...update, reason: "Missing slotUUID" });
        continue;
      }

      const { startTime, endTime } = parseSlotTimes(update);
      if (!startTime || !endTime) {
        skipped.push({ ...update, reason: "Invalid startTime or endTime" });
        continue;
      }

      // Find the current slot to ensure it exists and belongs to this branch
      const currentSlot = await Slot.findOne({ slotUUID, branchUUID });
      if (!currentSlot) {
        skipped.push({ ...update, reason: "Slot not found in this branch" });
        continue;
      }

      // Check for overlaps excluding the current slot
      const overlap = await Slot.findOne({
        branchUUID,
        slotUUID: { $ne: slotUUID },
        startTime: { $lt: endTime },
        endTime: { $gt: startTime },
      });

      if (overlap) {
        skipped.push({ ...update, reason: "Overlaps with another slot" });
        continue;
      }

      const updatePayload = {
        startTime,
        endTime,
      };

      if (update.totalTables != null) updatePayload.totalTables = Number(update.totalTables);
      if (update.availableTables != null) updatePayload.availableTables = Number(update.availableTables);

      const result = await Slot.findOneAndUpdate(
        { slotUUID },
        updatePayload,
        { new: true, runValidators: true }
      );

      if (result) updated.push(result);
      else skipped.push({ ...update, reason: "Failed to update" });
    }

    return res.status(207).json({
      message: `${updated.length} slot(s) updated successfully`,
      updated,
      skipped,
    });

  } catch (error) {
    console.error("Bulk update error:", error);
    res.status(500).json({ message: "Error during bulk update", error });
  }
};


// Delete a slot by slotUUID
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
