import Slot from "../models/Slot.js";
import Branch from "../models/Branch.js";
import Booking from "../models/userBooking.js";

// Create new slots for a branch
export const createSlot = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const { role, id: requesterId } = req.user;

    if (role === "branch" && (requesterId).toLowerCase() !== (branchUUID).toLowerCase()) {
      return res.status(403).json({
        status: "error",
        message: "Access denied",
      });
    }

    const slots = req.body.slots || [req.body];
    const days = req.body.days || 90;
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
    const { role, id: requesterId } = req.user;

    delete updateData.slotUUID;

    if (
      "totalOnlineBookings" in updateData ||
      "totalOfflineBookings" in updateData
    ) {
      return res.status(400).json({
        status: "error",
        message:
          "Updation of totalOnlineBookings or totalOfflineBookings is not allowed. These should only be updated through the booking system.",
      });
    }

    const rangeRegex = /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/;

    // Validate slotTime format and logic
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

    // Fetch current slot
    const currentSlot = await Slot.findOne({ slotUUID });
    if (!currentSlot) {
      return res.status(404).json({
        status: "error",
        message: "Slot not found",
      });
    }
    if (role === "branch" && currentSlot.branchUUID !== requesterId) {
      return res.status(404).json({
        status: "error",
        message: "Access denied",
      });
    }

    const online = currentSlot.totalOnlineBookings || 0;
    const offline = currentSlot.totalOfflineBookings || 0;

    // Prevent updating slotTime if there are bookings
    if (updateData.slotTime && (online > 0 || offline > 0)) {
      return res.status(400).json({
        status: "error",
        message: "Cannot update slotTime when bookings exist",
      });
    }

    // Validate availableTables >= online bookings
    if (
      updateData.availableTables !== undefined &&
      updateData.availableTables < online
    ) {
      return res.status(400).json({
        status: "error",
        message: "Available tables cannot be less than online bookings",
      });
    }

    // Validate totalTables >= total bookings
    if (
      updateData.totalTables !== undefined &&
      updateData.totalTables < online + offline
    ) {
      return res.status(400).json({
        status: "error",
        message: "Total tables cannot be less than total bookings",
      });
    }

    // Recalculate isActive if table counts are changing
    const newTotalTables =
      updateData.totalTables !== undefined
        ? updateData.totalTables
        : currentSlot.totalTables;

    const newAvailableTables =
      updateData.availableTables !== undefined
        ? updateData.availableTables
        : currentSlot.availableTables;

    if (
      updateData.totalTables !== undefined ||
      updateData.availableTables !== undefined
    ) {
      updateData.isActive = online + offline < newTotalTables;
    }

    // Normalize slotDate (optional best practice)
    if (updateData.slotDate) {
      const date = new Date(updateData.slotDate);
      date.setUTCHours(0, 0, 0, 0);
      updateData.slotDate = date;
    }

    // Prevent duplicate slotTime + slotDate + branchUUID
    const newSlotTime = updateData.slotTime || currentSlot.slotTime;
    const newSlotDate = updateData.slotDate || currentSlot.slotDate;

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

    const updatedSlot = await Slot.findOneAndUpdate(
      { slotUUID },
      { $set: updateData },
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
    const {role, id:requesterId} =req.body;
    if (role === "branch" && requesterId !== branchUUID){
      return res.status(402).json({
        status:"error",
        message:"Access Denied"
      })
    }

    console.log("Incoming updateData:", updateData);

    // Disallow certain fields
    if ("slotTime" in updateData || "slotDate" in updateData) {
      return res.status(400).json({
        status: "error",
        message:
          "Bulk update of slotTime or slotDate is not allowed due to uniqueness constraints. Update them individually.",
      });
    }

    if (
      "totalOnlineBookings" in updateData ||
      "totalOfflineBookings" in updateData
    ) {
      return res.status(400).json({
        status: "error",
        message:
          "Updation of totalOnlineBookings or totalOfflineBookings is not allowed. These should only be updated through the booking system.",
      });
    }

    const slots = await Slot.find({ branchUUID });
    if (slots.length === 0) {
      console.warn(`No slots found for branchUUID: ${branchUUID}`);
    }

    let modifiedCount = 0;

    for (const slot of slots) {
      const totalBookings =
        slot.totalOnlineBookings + slot.totalOfflineBookings;

      // Booking constraints
      if (
        updateData.availableTables !== undefined &&
        updateData.availableTables < slot.totalOnlineBookings
      ) {
        console.warn(
          `Skipping slot ${slot.slotUUID}: availableTables (${updateData.availableTables}) < totalOnlineBookings (${slot.totalOnlineBookings})`
        );
        continue;
      }

      if (
        updateData.totalTables !== undefined &&
        updateData.totalTables < totalBookings
      ) {
        console.warn(
          `Skipping slot ${slot.slotUUID}: totalTables (${updateData.totalTables}) < totalBookings (${totalBookings})`
        );
        continue;
      }

      const updatedSlot = { ...slot.toObject(), ...updateData };

      // Auto-update isActive flag
      const totalTables =
        updateData.totalTables !== undefined
          ? updateData.totalTables
          : slot.totalTables;

      const updatedBookings =
        slot.totalOnlineBookings + slot.totalOfflineBookings;

      updatedSlot.isActive = updatedBookings < totalTables;

      console.log(
        `Updating slot ${slot.slotUUID} with data:`,
        JSON.stringify(updatedSlot)
      );

      const result = await Slot.updateOne(
        { slotUUID: slot.slotUUID },
        updatedSlot,
        { runValidators: true }
      );

      if (result.modifiedCount > 0) {
        modifiedCount++;
      } else {
        console.warn(
          `Slot ${slot.slotUUID} matched but not modified. Possible identical data.`
        );
      }
    }

    return res.json({
      status: "success",
      message: `Updated ${modifiedCount} slot(s)`,
    });
  } catch (error) {
    console.error("Error during bulkUpdateSlots:", error);
    res.status(500).json({
      status: "error",
      message: "Error bulk updating slots",
      data: error.message || error,
    });
  }
};

// Delete a slot by slotUUID
export const deleteSlot = async (req, res) => {
  try {
    const { slotUUID } = req.params;

    const slot = await Slot.findOne({ slotUUID });

    if (!slot) {
      return res.status(404).json({
        status: "error",
        message: "Slot not found",
      });
    }

    const existingBookings = await Booking.findOne({ slotUUID });

    if (existingBookings) {
      return res.status(400).json({
        status: "error",
        message: "Cannot delete slot with existing bookings",
      });
    }

    await Slot.deleteOne({ slotUUID });

    return res.json({
      status: "success",
      message: "Slot deleted successfully",
      data: slot,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error deleting slot",
      data: error.message || error,
    });
  }
};

export const getSlotBasicDetailsByBranchId = async (req, res) => {
  const { branchUUID } = req.params;

  try {
    const slots = await Slot.find({ branchUUID, isActive: true });

    res.status(200).json({ success: true, data: slots });
  } catch (error) {
    console.error("Error fetching slots:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

export const deleteAllSlotsByStartAndEndDate = async (req, res) => {
  try {
    const { branchUUID, slotTime, startDate, endDate } = req.body;

    if (!branchUUID || !slotTime) {
      return res.status(400).json({
        message: "branchUUID and slotTime are required",
      });
    }

    const branch = await Branch.findOne({ branchUUID });
    if (!branch) {
      return res.status(404).json({ message: "Branch not found." });
    }

    const start = startDate ? new Date(startDate) : new Date();
    const end = endDate ? new Date(endDate) : undefined;

    const query = {
      branchUUID,
      slotTime,
      slotDate: { $gte: start },
    };
    if (end) query.slotDate.$lte = end;

    const slots = await Slot.find(query);
    const slotUUIDs = slots.map((slot) => slot.slotUUID);

    const bookings = await Booking.find({ slotUUID: { $in: slotUUIDs } });

    const bookingsBySlotUUID = bookings.reduce((acc, booking) => {
      if (!acc[booking.slotUUID]) acc[booking.slotUUID] = [];
      acc[booking.slotUUID].push(booking.id);
      return acc;
    }, {});

    const slotsToDelete = [];
    const blockedSlots = [];

    for (const slot of slots) {
      const bookingUUIDs = bookingsBySlotUUID[slot.slotUUID] || [];

      if (bookingUUIDs.length > 0) {
        blockedSlots.push({
          slotUUID: slot.slotUUID,
          slotDate: slot.slotDate,
          slotTime: slot.slotTime,
          bookingUUIDs,
          message: "Slot has existing user bookings and was not deleted.",
        });
      } else {
        slotsToDelete.push(slot.slotUUID);
      }
    }

    await Slot.deleteMany({ slotUUID: { $in: slotsToDelete } });

    return res.json({
      message: `${slotsToDelete.length} slot(s) deleted successfully.`,
      deletedCount: slotsToDelete.length,
      deletedSlotUUIDs: slotsToDelete,
      blockedSlots,
    });
  } catch (error) {
    console.error("Delete error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const updateAllSlotsByStartAndEndDate = async (req, res) => {
  try {
    const { branchUUID, slotTime, startDate, endDate, updateData } = req.body;
    const { role, id: requesterId } = req.user;
    if (role === "branch" && requesterId !== branchUUID) {
      return res.status(404).json({
        status: "error",
        message: "Access denied",
      });
    }
    delete updateData.totalOnlineBookings;
    delete updateData.totalOfflineBookings;

    if (!branchUUID || !slotTime || !updateData) {
      return res.status(400).json({
        message: "branchUUID, slotTime and updateData are required",
      });
    }

    const branch = await Branch.findOne({ branchUUID });
    if (!branch) {
      return res.status(404).json({ message: "Branch not found." });
    }

    const start = startDate ? new Date(startDate) : new Date();
    const end = endDate ? new Date(endDate) : undefined;

    const query = {
      branchUUID,
      slotTime,
      slotDate: { $gte: start },
    };

    if (end) query.slotDate.$lte = end;

    const slots = await Slot.find(query);
    const slotUUIDs = slots.map((s) => s.slotUUID);

    const bookings = await Booking.find({ slotUUID: { $in: slotUUIDs } });

    const bookingsBySlotUUID = bookings.reduce((acc, booking) => {
      if (!acc[booking.slotUUID]) acc[booking.slotUUID] = [];
      acc[booking.slotUUID].push(booking.id);
      return acc;
    }, {});

    const blockedSlots = [];
    let updatedCount = 0;

    for (const slot of slots) {
      const bookingUUIDs = bookingsBySlotUUID[slot.slotUUID] || [];
      const hasBookings = bookingUUIDs.length > 0;

      // Block slotTime update if bookings exist
      if (
        hasBookings &&
        updateData.slotTime !== undefined &&
        updateData.slotTime !== slot.slotTime
      ) {
        blockedSlots.push({
          slotUUID: slot.slotUUID,
          bookingUUIDs,
          message: "Cannot change slotTime for slot with existing bookings.",
        });
        continue;
      }

      const totalBookings =
        slot.totalOnlineBookings + slot.totalOfflineBookings;

      const availableTables =
        updateData.availableTables !== undefined
          ? updateData.availableTables
          : slot.availableTables;

      const totalTables =
        updateData.totalTables !== undefined
          ? updateData.totalTables
          : slot.totalTables;

      // ❌ Validation 1: availableTables must not be < totalOnlineBookings
      if (
        updateData.availableTables !== undefined &&
        availableTables < slot.totalOnlineBookings
      ) {
        blockedSlots.push({
          slotUUID: slot.slotUUID,
          bookingUUIDs,
          message:
            "Available tables cannot be less than current online bookings.",
        });
        continue;
      }

      // ❌ Validation 2: totalTables must not be < total bookings
      if (updateData.totalTables !== undefined && totalTables < totalBookings) {
        blockedSlots.push({
          slotUUID: slot.slotUUID,
          bookingUUIDs,
          message: "Total tables cannot be less than the sum of all bookings.",
        });
        continue;
      }

      // ✅ Recompute isActive if needed
      let newIsActive = slot.isActive;
      if (
        updateData.totalTables !== undefined ||
        updateData.totalOnlineBookings !== undefined ||
        updateData.totalOfflineBookings !== undefined
      ) {
        const updatedOnline =
          updateData.totalOnlineBookings ?? slot.totalOnlineBookings;
        const updatedOffline =
          updateData.totalOfflineBookings ?? slot.totalOfflineBookings;
        const totalUpdatedBookings = updatedOnline + updatedOffline;
        newIsActive = totalUpdatedBookings >= totalTables ? false : true;
      }

      const updatedSlotData = {
        ...updateData,
        isActive: newIsActive,
      };

      await Slot.findOneAndUpdate(
        { slotUUID: slot.slotUUID },
        { $set: updatedSlotData },
        { runValidators: true }
      );

      updatedCount++;
    }

    return res.json({
      message: `${updatedCount} slot(s) updated successfully.`,
      blockedSlots,
    });
  } catch (err) {
    console.error("Update error:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

// Generate Gap Slots
export const generateGapSlots = async (req, res) => {
  try {
    const addDays = (date, days) => {
      const d = new Date(date);
      d.setDate(d.getDate() + days);
      return d;
    };
    const formatDate = (date) => date.toISOString().split("T")[0];

    const today = new Date();
    const endDate = addDays(today, 90);

    const branches = await Branch.find({ isActive: true });

    if (!branches.length) {
      return res
        .status(404)
        .json({ status: "error", message: "No active branches found." });
    }

    let totalSlotsCreated = 0;

    for (const branch of branches) {
      const allSlots = await Slot.find({
        branchUUID: branch.branchUUID,
      }).lean();

      const slotGroups = {};

      // Group by slotTime
      allSlots.forEach((slot) => {
        const key = slot.slotTime;
        if (!slotGroups[key]) slotGroups[key] = [];
        slotGroups[key].push(slot);
      });

      for (const slotTime in slotGroups) {
        const slots = slotGroups[slotTime];

        // Get the latest slot date in this group
        const latestSlot = slots.reduce((latest, current) =>
          new Date(current.slotDate) > new Date(latest.slotDate)
            ? current
            : latest
        );

        // Existing date set for this slotTime
        const existingDatesSet = new Set(
          slots.map((s) => formatDate(s.slotDate))
        );

        let cursor = addDays(latestSlot.slotDate, 1);
        const newSlots = [];

        while (cursor <= endDate) {
          const cursorStr = formatDate(cursor);
          if (!existingDatesSet.has(cursorStr)) {
            newSlots.push({
              branchUUID: latestSlot.branchUUID,
              slotDate: new Date(cursor),
              slotTime: latestSlot.slotTime,
              durationMinutes: latestSlot.durationMinutes,
              totalTables: latestSlot.totalTables,
              availableTables: latestSlot.totalTables,
              isActive: true,
            });
          }
          cursor = addDays(cursor, 1);
        }

        if (newSlots.length > 0) {
          await Slot.insertMany(newSlots);
          totalSlotsCreated += newSlots.length;
        }
      }
    }

    res.status(200).json({
      status: "success",
      message: "Gap slots created for all branches and slot groups.",
      totalSlotsCreated,
    });
  } catch (error) {
    console.error("Error generating slots:", error);
    res.status(500).json({
      status: "error",
      message: "Internal server error",
      error: error.message,
    });
  }
};
