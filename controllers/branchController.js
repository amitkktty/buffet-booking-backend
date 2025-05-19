import mongoose from "mongoose";
import Branch from "../models/Branch.js";
import Slot from "../models/Slot.js";
import BranchSecret from "../models/BranchSecret.js";

// CREATE a new branch (super admin only)
export const createBranch = async (req, res) => {
  console.log("create branch");
  try {
    const {
      name,
      authorizedPerson,
      address,
      city,
      state,
      pin,
      contact,
      email,
      password,
      mapLink,
      slots,
    } = req.body;

    const branch = new Branch({
      name,
      authorizedPerson,
      address,
      city,
      state,
      pin,
      contact,
      email,
      password,
      mapLink,
      slots,
    });

    await branch.save();

    res.status(201).json({
      status: "success",
      message: "Branch created",
      data: branch,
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



export const createBranchWithSecretsAndSlots = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { branchData, branchSecretData, slotsData } = req.body;

    // 1. Create Branch
    const branch = new Branch(branchData);
    await branch.save({ session });

    const branchUUID = branch.branchUUID;

    // 2. Create BranchSecret
    const branchSecret = new BranchSecret({
      ...branchSecretData,
      branchUUID,
    });
    await branchSecret.save({ session });

    // 3. Create Slots
    const slotsToInsert = slotsData.map((slot) => ({
      ...slot,
      branchUUID,
    }));

    if (slotsToInsert.length > 0) {
      await Slot.insertMany(slotsToInsert, { session });
    }

    // 4. Commit transaction
    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      message: "Branch, secrets, and slots created successfully",
      branch: branch.toJSON(),
    });

  } catch (error) {
    await session.abortTransaction();
    session.endSession();

    console.error("Branch creation failed:", error);
    res.status(500).json({ message: "Failed to create branch", error: error.message });
  }
};


// GET all branches
export const getBranches = async (req, res) => {
  try {
    // Fetch all branches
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

// GET a branch by UUID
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

    res.status(200).json({
      status: "success",
      message: "Branch details fetched",
      data: branch,
    });
  } catch (err) {
    console.error("Error in getBranchByUUID:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to fetch branch",
      data: err.message,
    });
  }
};

//UPDATE branch by UUID
export const updateBranchInfo = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const updateFields = req.body;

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
  try {
    const branches = await Branch.find({}, "branchUUID name contact");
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

// DELETE a branch
export const deleteBranch = async (req, res) => {
  try {
    const { branchUUID } = req.params;

    // Delete the branch
    const deletedBranch = await Branch.findOneAndDelete({ branchUUID });

    if (!deletedBranch) {
      return res.status(404).json({
        status: "error",
        message: "Branch not found",
        data: null,
      });
    }

    // Delete related slots and secrets
    await Slot.deleteMany({ branchUUID });
    await BranchSecret.deleteOne({ branchUUID });

    res.status(200).json({
      status: "success",
      message: "Branch and related data deleted successfully",
      data: deletedBranch,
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

