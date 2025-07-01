import mongoose from "mongoose";
import Branch from "../models/Branch.js";
import Slot from "../models/Slot.js";
import BranchSecret from "../models/BranchSecret.js";
import fs from "fs";
import path from "path";
import price from "../models/price.js";
import User from "../models/userRegister.js";

// CREATE a new branch (super admin only)
export const createBranch = async (req, res) => {
  try {
    const {
      name,
      authorizedPerson,
      address,
      locality,
      city,
      state,
      pin,
      contact,
      email,
      password,
      mapLink,
      razorpayKey,
      razorpaySecret,
      slots,
      days,
    } = req.body;

    let slotData = [];
    if (slots) {
      try {
        slotData = typeof slots === "string" ? JSON.parse(slots) : slots;
      } catch (e) {
        return res.status(400).json({
          status: "error",
          message: "Invalid slots JSON",
        });
      }
    }

    const existingBranch = await Branch.findOne({
      $or: [{ email }, { contact }],
    });

    const existingUser = await User.findOne({
      $or: [{ email }, { phone: contact }],
    });

    if (existingBranch || existingUser) {
      let errors = [];

      if (existingBranch) {
        if (existingBranch.email === email) {
          errors.push("Branch with this email already exists");
        }
        if (existingBranch.contact === contact) {
          errors.push("Branch with this contact number already exists");
        }
      }

      if (existingUser) {
        if (existingUser.email === email) {
          errors.push("Email already registered with a user");
        }
        if (existingUser.phone === contact) {
          errors.push("Contact number already registered with a user");
        }
      }

      return res.status(400).json({
        status: "error",
        messages: errors,
      });
    }

    const displayPhoto = req.file ? `/uploads/${req.file.filename}` : "";

    const branch = new Branch({
      name,
      authorizedPerson,
      address,
      locality,
      city,
      state,
      pin,
      contact,
      email,
      password,
      mapLink,
      displayPhoto,
    });

    await branch.save();

    let secretDoc = null;
    if (razorpayKey && razorpaySecret) {
      const secret = new BranchSecret({
        branchUUID: branch.branchUUID,
        razorpayKey,
        razorpaySecret,
      });
      secretDoc = await secret.save();
    }

    const slotsToCreate = [];
    const seen = new Set();
    const baseDate = new Date(); // today

    const timeRangeRegex =
      /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/;

    for (const slot of slotData) {
      const {
        slotTime,
        totalTables,
        availableTables,
        isActive = true,
        durationMinutes = 60,
      } = slot;

      if (!slotTime || totalTables == null || availableTables == null) continue;
      if (!timeRangeRegex.test(slotTime)) continue;

      const total = Number(totalTables);
      const available = Number(availableTables);
      if (isNaN(total) || isNaN(available) || available > total) continue;

      const [, sh, sm, eh, em] = slotTime.match(timeRangeRegex).map(Number);
      if (eh * 60 + em <= sh * 60 + sm) continue;

      const loopTime = days || 90;

      for (let i = 0; i < loopTime; i++) {
        const slotDate = new Date(baseDate);
        slotDate.setDate(baseDate.getDate() + i);
        slotDate.setUTCHours(0, 0, 0, 0); // Midnight UTC

        const uniqueKey = slotTime + slotDate.toISOString().slice(0, 10);
        if (seen.has(uniqueKey)) continue;
        seen.add(uniqueKey);

        slotsToCreate.push({
          branchUUID: branch.branchUUID,
          slotTime,
          slotDate,
          durationMinutes,
          totalTables: total,
          availableTables: available,
          isActive,
        });
      }
    }

    // ==== Check existing slots in DB and filter duplicates before insert ====
    const keysToCheck = slotsToCreate.map((s) => ({
      branchUUID: s.branchUUID,
      slotDate: s.slotDate,
      slotTime: s.slotTime,
    }));

    // Find existing slots matching branchUUID + slotDate + slotTime
    const existingSlots = await Slot.find({
      $or: keysToCheck,
    })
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

    // Filter out slots already existing in DB
    const filteredSlotsToCreate = slotsToCreate.filter(
      (s) =>
        !existingSet.has(
          s.branchUUID +
            "_" +
            s.slotDate.toISOString().slice(0, 10) +
            "_" +
            s.slotTime
        )
    );

    let insertedSlots = [];
    if (filteredSlotsToCreate.length > 0) {
      insertedSlots = await Slot.insertMany(filteredSlotsToCreate, {
        ordered: false,
      });
    }

    res.status(201).json({
      status: "success",
      message: "Branch created",
      data: {
        branch,
        secret: secretDoc,
        slots: insertedSlots,
      },
    });
  } catch (err) {
    if (err.code === 11000) {
      const dupField = Object.keys(err.keyPattern)[0];
      return res.status(400).json({
        status: "error",
        message:
          dupField === "email"
            ? "Branch with this email already exists"
            : "Branch with this contact number already exists",
      });
    }

    res.status(500).json({
      status: "error",
      message: "Failed to create branch",
      data: err.message,
    });
  }
};

export const updateBranchAllDetails = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const updates = req.body;
    const slotUpdates = JSON.parse(updates.slots || "[]");

    const { role, id: userBranchUUID } = req.user; // Here we use `id` (which holds branchUUID) from the token

    //  Authorization: only the branch owner or admin can update
    if (role === "branch" && userBranchUUID !== branchUUID) {
      return res.status(403).json({
        status: "error",
        message: "Unauthorized: You can only update your own branch",
      });
    }

    const branch = await Branch.findOne({ branchUUID });
    if (!branch) {
      return res
        .status(404)
        .json({ status: "error", message: "Branch not found" });
    }

    // Handle optional file upload
    if (req.file) {
      updates.displayPhoto = `/uploads/${req.file.filename}`;
    }
    if (req.file && branch.displayPhoto) {
      const oldPhotoPath = path.join(process.cwd(), branch.displayPhoto);
      fs.unlink(oldPhotoPath, (err) => {
        if (err) console.warn("Failed to delete old photo:", err);
      });
    }

    // Only update the fields that are present and non-empty
    const allowedFields = [
      "name",
      "authorizedPerson",
      "address",
      "locality",
      "city",
      "state",
      "pin",
      "contact",
      "email",
      "password",
      "mapLink",
      "razorpayKey",
      "razorpaySecret",
      "displayPhoto",
      "isActive",
    ];

    for (const field of allowedFields) {
      if (updates[field] === undefined || updates[field] === "") continue;

      if (field === "isActive" && updates[field] === false) {
        // Check if there are any upcoming slots with bookings
        const today = new Date();
        const hasBookings = await Slot.exists({
          branchUUID,
          slotDate: { $gte: today },
          $or: [
            { totalOnlineBookings: { $gt: 0 } },
            { totalOfflineBookings: { $gt: 0 } },
          ],
        });

        if (hasBookings) {
          return res.status(400).json({
            status: "error",
            message:
              "Cannot deactivate branch with existing bookings in upcoming slots.",
          });
        }
      }

      branch[field] = updates[field];
    }

    await branch.save();

    // Update Razorpay secrets if provided
    let secretDoc = null;
    if (updates.razorpayKey && updates.razorpaySecret) {
      secretDoc = await BranchSecret.findOneAndUpdate(
        { branchUUID },
        {
          razorpayKey: updates.razorpayKey,
          razorpaySecret: updates.razorpaySecret,
        },
        { new: true, upsert: true }
      );
    }

    // Process slots update
    let updatedSlots = [];
    if (Array.isArray(slotUpdates)) {
      for (const slot of slotUpdates) {
        const { slotUUID, slotTime, totalTables, availableTables, isActive } =
          slot;

        if (!slotUUID) continue;

        const slotDoc = await Slot.findOne({ slotUUID });
        if (!slotDoc) continue;

        if (slotTime) slotDoc.slotTime = slotTime;
        if (totalTables != null) slotDoc.totalTables = Number(totalTables);
        if (availableTables != null)
          slotDoc.availableTables = Number(availableTables);
        if (typeof isActive === "boolean") slotDoc.isActive = isActive;

        await slotDoc.save();
        updatedSlots.push(slotDoc);
      }
    }

    res.status(200).json({
      status: "success",
      message: "Branch updated successfully",
      data: {
        branch,
        secret: secretDoc,
        slots: updatedSlots,
      },
    });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: "Failed to update branch",
      data: err.message,
    });
  }
};

//GET Branch details along with its slots
export const getBranches = async (req, res) => {
  try {
    const branches = await Branch.find().select("-password");
    const branchesWithSlots = await Promise.all(
      branches.map(async (branch) => {
        const slots = await Slot.find({ branchUUID: branch.branchUUID });
        return {
          ...branch.toObject(),
          slots,
        };
      })
    );

    res.status(200).json({
      status: "success",
      message: "Branches with slots fetched",
      data: branchesWithSlots,
    });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: "Failed to fetch branches with slots",
      data: err.message,
    });
  }
};

export const getBranchByUUID = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const branch = await Branch.findOne({ branchUUID }).select("-password");

    if (!branch) {
      return res.status(404).json({
        status: "error",
        message: "Branch not found",
        data: null,
      });
    }

    const slots = await Slot.find({ branchUUID }).sort({
      slotTime: 1,
    });

    res.status(200).json({
      status: "success",
      message: "Branch details and slots fetched",
      data: {
        branch,
        slots,
      },
    });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: "Failed to fetch branch and slots",
      data: err.message,
    });
  }
};

export const updateBranchInfo = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const updateFields = req.body;

    if (req.file) {
      const branch = await Branch.findOne({ branchUUID });
      if (!branch) {
        return res
          .status(404)
          .json({ status: "error", message: "Branch not found" });
      }

      if (branch.displayPhoto) {
        const oldPhotoPath = path.join(process.cwd(), branch.displayPhoto);
        fs.unlink(oldPhotoPath, (err) => {
          if (err) console.warn("Failed to delete old photo:", err);
        });
      }

      updateFields.displayPhoto = `/uploads/${req.file.filename}`;
    }

    const updatedBranch = await Branch.findOneAndUpdate(
      { branchUUID },
      updateFields,
      { new: true }
    ).select("-password");

    if (!updatedBranch) {
      return res.status(404).json({
        status: "error",
        message: "Branch not found",
      });
    }

    res.status(200).json({
      status: "success",
      message: "Branch info updated",
      data: updatedBranch,
    });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: "Failed to update branch info",
      data: err.message,
    });
  }
};

//get all branches with inactive:true
export const getAllBranchesBasicInfo = async (req, res) => {
  try {
    const branches = await Branch.find(
      { isActive: true },
      "branchUUID name contact mapLink authorizedPerson address"
    );

    res.status(200).json({
      status: "success",
      message: "Basic branch info fetched",
      data: branches,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Server error while retrieving branches",
      data: error.message,
    });
  }
};

export const uploadBranchPhoto = async (req, res) => {
  try {
    const branch = await Branch.findOne({
      branchUUID: req.params.branchUUID,
    });
    if (!branch) return res.status(404).send("Branch not found");

    branch.displayPhoto = `/uploads/${req.file.filename}`;
    await branch.save();

    res.json({
      message: "Photo uploaded successfully",
      path: branch.displayPhoto,
    });
  } catch (err) {
    res.status(500).send(err.message);
  }
};

export const deleteBranch = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const branch = await Branch.findOne({ branchUUID });
    if (!branch) {
      return res.status(404).json({
        status: "error",
        message: "Branch not found",
        data: null,
      });
    }

    if (branch.displayPhoto) {
      const photoPath = path.join(process.cwd(), branch.displayPhoto);
      fs.unlink(photoPath, (err) => {
        if (err) console.warn("Failed to delete branch photo:", err);
      });
    }

    await Branch.deleteOne({ branchUUID });
    await Slot.deleteMany({ branchUUID });
    await BranchSecret.deleteOne({ branchUUID });

    res.status(200).json({
      status: "success",
      message: "Branch and related data deleted successfully",
      data: branch,
    });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: "Failed to delete branch",
      data: err.message,
    });
  }
};
