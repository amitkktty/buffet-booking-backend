import mongoose from "mongoose";
import Branch from "../models/Branch.js";
import Slot from "../models/Slot.js";
import BranchSecret from "../models/BranchSecret.js";
import fs from "fs";
import path from "path";

// CREATE a new branch (super admin only)
export const createBranch = async (req, res) => {
  try {
    console.log("create branch");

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
      slots = [],
    } = req.body;

    const existingBranch = await Branch.findOne({ email });
    if (existingBranch) {
      return res.status(400).json({
        status: "error",
        message: "Branch with this email already exists",
      });
    }

    const displayPhoto = req.file ? `/uploads/${req.file.filename}` : "";

    // 1. Create branch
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

    // 2. Save razorpay secret if provided
    let secretDoc = null;
    if (razorpayKey && razorpaySecret) {
      const secret = new BranchSecret({
        branchUUID: branch.branchUUID,
        razorpayKey,
        razorpaySecret,
      });
      secretDoc = await secret.save();
    }

    // 3. Save slots if provided
    let insertedSlots = [];
    if (Array.isArray(slots) && slots.length > 0) {
      const slotsToCreate = [];
      const seen = new Set();

      slots.forEach((slot) => {
        const {
          startTime,
          endTime,
          totalTables,
          availableTables,
          isActive = true,
        } = slot;

        if (
          !startTime ||
          !endTime ||
          totalTables == null ||
          availableTables == null
        ) {
          console.warn("Skipping slot missing required fields:", slot);
          return;
        }

        if (
          isNaN(new Date(startTime).getTime()) ||
          isNaN(new Date(endTime).getTime())
        ) {
          console.warn("Skipping slot invalid date format:", slot);
          return;
        }

        const key = `${new Date(startTime).toISOString()}-${new Date(
          endTime
        ).toISOString()}`;
        if (seen.has(key)) {
          console.warn("Skipping duplicate slot:", key);
          return;
        }

        seen.add(key);

        slotsToCreate.push({
          branchUUID: branch.branchUUID,
          startTime: new Date(startTime),
          endTime: new Date(endTime),
          totalTables: Number(totalTables),
          availableTables: Number(availableTables),
          isActive,
        });
      });

      console.log("Prepared slots to insert:", slotsToCreate);

      if (slotsToCreate.length > 0) {
        try {
          const inserted = await Slot.insertMany(slotsToCreate);
          console.log("Inserted slots:", inserted);
          insertedSlots = inserted;
        } catch (err) {
          console.error("Error inserting slots:", err);
          return res.status(500).json({
            status: "error",
            message: "Failed to insert slots",
            data: err.message,
          });
        }
      } else {
        console.log("No valid slots to insert.");
      }
    }

    // Prepare response with branch, secret and slots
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
    console.error("Error in createBranch:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to create branch",
      data: err.message,
    });
  }
};

// GET all branches with their slots
export const getBranches = async (req, res) => {
  try {
    // Fetch all branches
    console.log("getbranches hit1");
    const branches = await Branch.find().select("-password");

    // Map over branches and fetch slots for each
    const branchesWithSlots = await Promise.all(
      branches.map(async (branch) => {
        const slots = await Slot.find({ branchUUID: branch.branchUUID });
        return {
          ...branch.toObject(), // convert Mongoose doc to plain object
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
    console.error("Error in getBranches:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to fetch branches with slots",
      data: err.message,
    });
  }
};

// GET a branch by UUID with their slots
export const getBranchByUUID = async (req, res) => {
  try {
    const { branchUUID } = req.params;

    // Fetch the branch without password
    const branch = await Branch.findOne({ branchUUID }).select("-password");

    if (!branch) {
      return res.status(404).json({
        status: "error",
        message: "Branch not found",
        data: null,
      });
    }

    // Fetch all active slots for this branch
    const slots = await Slot.find({ branchUUID, isActive: true }).sort({
      startTime: 1,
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
    console.error("Error in getBranchByUUID:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to fetch branch and slots",
      data: err.message,
    });
  }
};

//UPDATE branch by UUID
export const updateBranchInfo = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const updateFields = req.body;

    // If a new photo is uploaded, handle file replacement
    if (req.file) {
      // Find current branch to get old photo filename
      const branch = await Branch.findOne({ branchUUID });
      if (!branch) {
        return res
          .status(404)
          .json({ status: "error", message: "Branch not found" });
      }

      // Delete old photo if exists
      if (branch.displayPhoto) {
        const oldPhotoPath = path.join(process.cwd(), branch.displayPhoto);
        fs.unlink(oldPhotoPath, (err) => {
          if (err) console.warn("Failed to delete old photo:", err);
        });
      }

      // Set new photo path in updateFields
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
    console.error("Error in updateBranchInfo:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to update branch info",
      data: err.message,
    });
  }
};

// Get All Branches (UUID, Name, Contact)
export const getAllBranchesBasicInfo = async (req, res) => {
  console.log("basic-info");
  try {
    const branches = await Branch.find({}, "branchUUID name contact");
    console.log("basic-info2");
    res.status(200).json({
      status: "success",
      message: "Basic branch info fetched",
      data: branches,
    });
  } catch (error) {
    console.error("Error in getAllBranchesBasicInfo:", error);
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

// DELETE a branch
export const deleteBranch = async (req, res) => {
  try {
    const { branchUUID } = req.params;

    // Find branch first (to get photo path)
    const branch = await Branch.findOne({ branchUUID });
    if (!branch) {
      return res.status(404).json({
        status: "error",
        message: "Branch not found",
        data: null,
      });
    }

    // Delete photo from disk if exists
    if (branch.displayPhoto) {
      const photoPath = path.join(process.cwd(), branch.displayPhoto);
      fs.unlink(photoPath, (err) => {
        if (err) console.warn("Failed to delete branch photo:", err);
      });
    }

    // Delete the branch
    await Branch.deleteOne({ branchUUID });

    // Delete related slots and secrets
    await Slot.deleteMany({ branchUUID });
    await BranchSecret.deleteOne({ branchUUID });

    res.status(200).json({
      status: "success",
      message: "Branch and related data deleted successfully",
      data: branch,
    });
  } catch (err) {
    console.error("Error in deleteBranch:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to delete branch",
      data: err.message,
    });
  }
};
