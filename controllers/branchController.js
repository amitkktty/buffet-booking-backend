import mongoose from "mongoose";
import Branch from "../models/Branch.js";
import Slot from "../models/Slot.js";
import BranchSecret from "../models/BranchSecret.js";
import fs from "fs";
import path from "path";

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
    } = req.body;

    const slotData = JSON.parse(slots);
    const existingBranch = await Branch.findOne({ email });
    if (existingBranch) {
      return res.status(400).json({
        status: "error",
        message: "Branch with this email already exists",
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

    let insertedSlots = [];
    if (Array.isArray(slotData) && slotData.length > 0) {
      const slotsToCreate = [];
      const seen = new Set();

      const rangeRegex = /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/;

      slotData.forEach((slot) => {
        const {
          slotTime,
          totalTables,
          availableTables,
          isActive = true,
        } = slot;

        if (!slotTime || totalTables == null || availableTables == null) {
          console.warn("Skipping slot missing required fields:", slot);
          return;
        }

        const total = Number(totalTables);
        const available = Number(availableTables);

        if (isNaN(total) || isNaN(available)) {
          console.warn("Skipping slot with invalid number values:", slot);
          return;
        }

        if (available > total) {
          console.warn("Skipping slot where availableTables > totalTables:", slot);
          return;
        }

        if (!rangeRegex.test(slotTime)) {
          console.warn("Skipping slot invalid slotTime format:", slot);
          return;
        }

        const [, sh, sm, eh, em] = slotTime.match(rangeRegex).map(Number);
        const start = sh * 60 + sm;
        const end = eh * 60 + em;
        if (end <= start) {
          console.warn("Skipping slot where endTime <= startTime:", slot);
          return;
        }

        if (seen.has(slotTime)) {
          console.warn("Skipping duplicate slotTime in request:", slotTime);
          return;
        }

        seen.add(slotTime);

        slotsToCreate.push({
          branchUUID: branch.branchUUID,
          slotTime,
          totalTables: total,
          availableTables: available,
          isActive,
        });
      });

      if (slotsToCreate.length > 0) {
        try {
          const inserted = await Slot.insertMany(slotsToCreate, {
            ordered: false,
          });
          insertedSlots = inserted;
        } catch (err) {
          if (err.code === 11000 || err.writeErrors) {
            return res.status(207).json({
              status: "error",
              message:
                "Partial success. Some slots inserted, others duplicate.",
              data: {
                inserted: insertedSlots,
                duplicates: err.writeErrors?.map((e) => e.err.op.slotTime),
              },
            });
          }
          return res.status(500).json({
            status: "error",
            message: "Failed to insert slots",
            data: err.message,
          });
        }
      }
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
    ];

    allowedFields.forEach((field) => {
      if (updates[field] !== undefined && updates[field] !== "") {
        branch[field] = updates[field];
      }
    });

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

    const slots = await Slot.find({ branchUUID, isActive: true }).sort({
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

export const getAllBranchesBasicInfo = async (req, res) => {
  try {
    const branches = await Branch.find({}, "branchUUID name contact");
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
    const branchAdmin = await Branch.findById(req.params.id);
    if (!branchAdmin) return res.status(404).send("Branch not found");

    branchAdmin.displayPhoto = `/uploads/${req.file.filename}`;
    await branchAdmin.save();

    res.json({
      message: "Photo uploaded successfully",
      path: branchAdmin.displayPhoto,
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
