import Slot from "../models/Slot.js";
import Branch from "../models/Branch.js";

// Create new slots for a branch
export const createSlot = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const slots = req.body.slots || [req.body];
    const days = req.body.days || 30;
    const baseDate = req.body.startDate
      ? new Date(req.body.startDate)
      : new Date();
    baseDate.setUTCHours(0, 0, 0, 0);

    const branch = await Branch.findOne({ branchUUID });
    if (!branch) {
      return res.status(404).json({
        status: "error",
        message: "Branch not found",
      });
    }

    const slotsToInsert = [];
    const seen = new Set();
    const validationErrors = [];
    const timeRangeRegex =
      /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/;

    for (let index = 0; index < slots.length; index++) {
      const slot = slots[index];
      const {
        slotTime,
        totalTables,
        availableTables,
        isActive = true,
        durationMinutes = 60,
      } = slot;

      const error = { index, errors: [] };

      if (!slotTime) error.errors.push("Missing 'slotTime'");
      if (totalTables == null) error.errors.push("Missing 'totalTables'");
      if (availableTables == null)
        error.errors.push("Missing 'availableTables'");
      if (slotTime && !timeRangeRegex.test(slotTime)) {
        error.errors.push("Invalid 'slotTime' format, expected HH:MM-HH:MM");
      }

      const total = Number(totalTables);
      const available = Number(availableTables);

      if (!isNaN(total) && !isNaN(available) && available > total) {
        error.errors.push(
          "'availableTables' cannot be greater than 'totalTables'"
        );
      }

      if (slotTime && timeRangeRegex.test(slotTime)) {
        const [, sh, sm, eh, em] = slotTime.match(timeRangeRegex).map(Number);
        if (eh * 60 + em <= sh * 60 + sm) {
          error.errors.push("'slotTime' end must be after start");
        }
      }

      if (error.errors.length > 0) {
        validationErrors.push(error);
        continue;
      }

      for (let i = 0; i < days; i++) {
        const slotDate = new Date(baseDate);
        slotDate.setDate(baseDate.getDate() + i);
        slotDate.setUTCHours(0, 0, 0, 0);

        const uniqueKey = `${slotTime}_${slotDate.toISOString().slice(0, 10)}`;
        if (seen.has(uniqueKey)) continue;
        seen.add(uniqueKey);

        slotsToInsert.push({
          branchUUID,
          slotTime,
          slotDate,
          durationMinutes,
          totalTables: total,
          availableTables: available,
          isActive,
        });
      }
    }

    if (validationErrors.length > 0) {
      return res.status(400).json({
        status: "error",
        message: "One or more slots failed validation",
        validationErrors,
      });
    }

    const keysToCheck = slotsToInsert.map((s) => ({
      branchUUID: s.branchUUID,
      slotDate: s.slotDate,
      slotTime: s.slotTime,
    }));

    const existingSlots = await Slot.find({ $or: keysToCheck })
      .select("branchUUID slotDate slotTime")
      .lean();

    const existingSet = new Set(
      existingSlots.map(
        (s) =>
          s.branchUUID +
          "_" +
          s.slotDate.toISOString().slice(0, 10) +
          "_" +
          s.slotTime
      )
    );

    const filteredSlotsToInsert = slotsToInsert.filter(
      (s) =>
        !existingSet.has(
          s.branchUUID +
            "_" +
            s.slotDate.toISOString().slice(0, 10) +
            "_" +
            s.slotTime
        )
    );

    if (filteredSlotsToInsert.length === 0) {
      return res.status(400).json({
        status: "error",
        message: "No valid or non-duplicate slots to insert",
      });
    }

    const inserted = await Slot.insertMany(filteredSlotsToInsert, {
      ordered: false,
    });

    return res.status(201).json({
      status: "success",
      message: `Inserted ${inserted.length} slot(s) successfully`,
      data: inserted,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error creating slots",
      data: error.message || error,
    });
  }
};

// Get all slots for a branch
export const getSlotsByBranch = async (req, res) => {
  try {
    const { branchUUID } = req.params;

    // 🔍 Check if branch exists
    const branchExists = await Branch.findOne({ branchUUID });
    if (!branchExists) {
      return res.status(404).json({
        status: "error",
        message: "Branch not found",
      });
    }

    const slots = await Slot.find({ branchUUID }).sort({ slotTime: 1 });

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

      const [, sh, sm, eh, em] = updateData.slotTime
        .match(rangeRegex)
        .map(Number);
      if (eh * 60 + em <= sh * 60 + sm) {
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

    const newSlotTime = updateData.slotTime || currentSlot.slotTime;
    const newSlotDate = updateData.slotDate || currentSlot.slotDate;

    // Conflict check (prevent duplicate date+time for same branch)
    const conflict = await Slot.findOne({
      branchUUID: currentSlot.branchUUID,
      slotDate: newSlotDate,
      slotTime: newSlotTime,
      slotUUID: { $ne: slotUUID },
    });

    if (conflict) {
      return res.status(409).json({
        status: "error",
        message: "Another slot already exists with the same time and date",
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

    const updatedSlot = await Slot.findOneAndUpdate({ slotUUID }, updateData, {
      new: true,
      runValidators: true,
    });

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
    const { date, bookingMode } = req.query;

    if (!branchUUID) {
      return res.status(400).json({ error: "branchUUID is required" });
    }

    // Validate and normalize date
    if (date && isNaN(Date.parse(date))) {
      return res.status(400).json({ error: "Invalid date format" });
    }

    const targetDate = date ? new Date(date) : new Date();
    targetDate.setUTCHours(0, 0, 0, 0);

    const endOfDay = new Date(targetDate);
    endOfDay.setUTCHours(23, 59, 59, 999);

    // Base filter
    const query = {
      branchUUID,
      isActive: true,
      slotDate: {
        $gte: targetDate,
        $lte: endOfDay,
      },
    };

    // Add dynamic $expr condition
    // Default: exclude fully booked slots (based on total bookings)
    let exprFilter = {
      $lt: [
        { $add: ["$totalOnlineBookings", "$totalOfflineBookings"] },
        "$totalTables",
      ],
    };

    if (bookingMode === "online") {
      exprFilter = {
        $lt: ["$totalOnlineBookings", "$availableTables"],
      };
    } else if (bookingMode === "offline") {
      // Technically same as default, so this could be skipped
      exprFilter = {
        $lt: [
          { $add: ["$totalOnlineBookings", "$totalOfflineBookings"] },
          "$totalTables",
        ],
      };
    }

    if (exprFilter) {
      query.$expr = exprFilter;
    }

    const slots = await Slot.find(query)
      .select("-_id -__v")
      .sort({ slotTime: 1 });

    return res.status(200).json({ data: slots });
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

    if ("slotTime" in updateData || "slotDate" in updateData) {
      return res.status(400).json({
        status: "error",
        message:
          "Bulk update of slotTime or slotDate is not allowed due to uniqueness constraints. Update individually.",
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
    const slots = await Slot.find({ branchUUID, isActive: true });

    res.status(200).json({ success: true, data: slots });
  } catch (error) {
    console.error("Error fetching slots:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Generate Gap Slots

export const generateGapSlots = async (req, res) => {
  try {
    const addDays = (date, days) => {
      const newDate = new Date(date);
      newDate.setDate(newDate.getDate() + days);
      return newDate;
    };

    const formatDate = (date) => date.toISOString().split("T")[0];
    const today = new Date();
    const endDate = addDays(today, 100);
    
    const branches = await Branch.find({ isActive: true });
    console.log("branches", branches);
    if (branches.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "No active branches found.",
      });
    }

    let totalSlotsAdded = 0;
    let createdInitialSlots = 0;
    let branchesWithoutSlots = [];

    for (const branch of branches) {
      const branchUUID = branch.branchUUID;

      let latestSlot = await Slot.findOne({ branchUUID })
        .sort({ slotDate: -1 })
        .lean();

      // ❗ Create a default slot if no slot exists yet
      if (!latestSlot) {
        branchesWithoutSlots.push(branchUUID);

        const defaultSlot = {
          branchUUID,
          slotDate: today,
          slotTime: "12:00-13:00",
          durationMinutes: 60,
          totalTables: 10,
          availableTables: 10,
          isActive: true,
        };

        await Slot.create(defaultSlot);
        latestSlot = defaultSlot;
        createdInitialSlots++;
      }

      const existingSlotDates = await Slot.find({ branchUUID }).distinct(
        "slotDate"
      );
      const existingDateStrings = new Set(
        existingSlotDates.map((d) => formatDate(d))
      );

      const newSlots = [];
      let cursor = new Date(latestSlot.slotDate);
      cursor.setDate(cursor.getDate() + 1);

      while (cursor <= endDate) {
        const dateStr = formatDate(cursor);
        if (!existingDateStrings.has(dateStr)) {
          newSlots.push({
            branchUUID,
            slotDate: new Date(cursor),
            slotTime: latestSlot.slotTime,
            durationMinutes: latestSlot.durationMinutes,
            totalTables: latestSlot.totalTables,
            availableTables: latestSlot.totalTables,
            isActive: true,
          });
        }
        cursor.setDate(cursor.getDate() + 1);
      }

      if (newSlots.length > 0) {
        await Slot.insertMany(newSlots);
        totalSlotsAdded += newSlots.length;
      }
    }

    res.status(200).json({
      status: "success",
      message: "Gap slots generated successfully.",
      totalSlotsAdded,
      createdInitialSlots,
      branchesWithoutSlots,
    });
  } catch (error) {
    console.error("Error generating gap slots:", error);
    res.status(500).json({
      status: "error",
      message: "Failed to generate gap slots.",
      error: error.message,
    });
  }
};
