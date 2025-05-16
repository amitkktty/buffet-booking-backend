import Branch from "../models/Branch.js";

// CREATE a new branch (super admin only)
export const createBranch = async (req, res) => {
  console.log("create branch"); 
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
      slots,
    } = req.body;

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

// GET all branches
export const getBranches = async (req, res) => {
  try {
    const branches = await Branch.find().select("-password");
    res.status(200).json({
      status: "success",
      message: "Branches fetched",
      data: branches,
    });
  } catch (err) {
    console.error("Error in getBranches:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to fetch branches",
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

// Get available slots for a branch
export const getAvailableSlotsByBranchUUID = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const branch = await Branch.findOne({ branchUUID }, { _id: 0, slots: 1 });

    if (!branch) {
      return res.status(404).json({
        status: "error",
        message: "Branch not found",
        data: null,
      });
    }

    const availableSlots = branch.slots.filter(
      slot => slot.availableTables > 0
    );

    res.status(200).json({
      status: "success",
      message: "Available slots fetched",
      data: availableSlots,
    });
  } catch (error) {
    console.error("Error in getAvailableSlotsByBranchUUID:", error);
    res.status(500).json({
      status: "error",
      message: "Server error while retrieving slots",
      data: error.message,
    });
  }
};

// UPDATE branch slots
export const updateBranchSlots = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const { slots } = req.body;

    const updatedSlots = slots.map(slot => ({
      ...slot,
      branchUUID,
    }));

    const updatedBranch = await Branch.findOneAndUpdate(
      { branchUUID },
      { slots: updatedSlots },
      { new: true }
    );

    if (!updatedBranch) {
      return res.status(404).json({
        status: "error",
        message: "Branch not found",
        data: null,
      });
    }

    res.status(200).json({
      status: "success",
      message: "Slots updated",
      data: updatedBranch,
    });
  } catch (err) {
    console.error("Error in updateBranchSlots:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to update slots",
      data: err.message,
    });
  }
};

// DELETE a branch
export const deleteBranch = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const deletedBranch = await Branch.findOneAndDelete({ branchUUID });

    if (!deletedBranch) {
      return res.status(404).json({
        status: "error",
        message: "Branch not found",
        data: null,
      });
    }

    res.status(200).json({
      status: "success",
      message: "Branch deleted successfully",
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
