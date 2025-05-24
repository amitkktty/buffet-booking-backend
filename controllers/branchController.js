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

        if (!rangeRegex.test(slotTime)) {
          console.warn("Skipping slot invalid slotTime format:", slot);
          return;
        }

        if (availableTables > totalTables) {
          console.warn("Skipping slot where availableTables > totalTables:", slot);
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
          totalTables: Number(totalTables),
          availableTables: Number(availableTables),
          isActive,
        });
      });

      if (slotsToCreate.length > 0) {
        try {
          const inserted = await Slot.insertMany(slotsToCreate, { ordered: false });
          insertedSlots = inserted;
        } catch (err) {
          if (err.code === 11000 || err.writeErrors) {
            return res.status(207).json({
              status: "error",
              message: "Partial success. Some slots inserted, others duplicate.",
              data: {
                inserted: insertedSlots,
                duplicates: err.writeErrors?.map(e => e.err.op.slotTime),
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
