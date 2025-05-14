import Branch from "../models/Branch.js";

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
      slots,
    } = req.body;

    // Create a new branch using the provided data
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
      password, // Ensure password is hashed before storing (use bcrypt or similar)
      mapLink,
      slots,
    });

    await branch.save();
    res.status(201).json({ message: "Branch created", branch });
  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to create branch", details: err.message });
  }
};

// GET all branches
export const getBranches = async (req, res) => {
  try {
    const branches = await Branch.find().select("-password");
    res.json(branches);
  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to fetch branches", details: err.message });
  }
};

//Get All Branches (UUID, Name, Contact)
export const getAllBranchesBasicInfo = async (req, res) => {
  try {
    const branches = await Branch.find({}, "branchUUID name contact");
    res.status(200).json(branches);
  } catch (error) {
    console.error("Error fetching branches:", error);
    res
      .status(500)
      .json({ message: "Server error while retrieving branches." });
  }
};

// GET a branch by UUID (instead of ID)
export const getBranchByUUID = async (req, res) => {
  try {
    const { branchUUID } = req.params;

    // Find the branch using branchUUID
    const branch = await Branch.findOne({ branchUUID });

    if (!branch) {
      return res.status(404).json({ message: "Branch not found" });
    }

    res.status(200).json(branch);
  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to fetch branch", details: err.message });
  }
};

// Controller to get available slots for a specific branch based on branchUUID
export const getAvailableSlotsByBranchUUID = async (req, res) => {
  try {
    const { branchUUID } = req.params; // Extract branchUUID from request params

    console.log("branchesSlotsCheck");
    // Find branch by UUID and return only the 'slots' field
    const branch = await Branch.findOne(
      { branchUUID: "05684cb9-e512-4ffa-97b8-b892fe13c11b/slots" },
      { slots: 1 } // We only need the slots field
    );
    // console.log('branchesSlotsCheck1',branch)

    if (!branch) {
      return res.status(404).json({ message: "Branch not found." });
    }

    // Send available slots back
    res.status(200).json(branch.slots);
  } catch (error) {
    console.error("Error fetching slots:", error);
    res.status(500).json({ message: "Server error while retrieving slots." });
  }
};

// UPDATE branch slots (used by admins)
export const updateBranchSlots = async (req, res) => {
  try {
    const { branchUUID } = req.params; // Use branchUUID instead of _id
    const { slots } = req.body;

    // Find the branch by branchUUID and update the slots
    const updatedBranch = await Branch.findOneAndUpdate(
      { branchUUID }, // Use branchUUID to find the branch
      { slots },
      { new: true }
    );

    if (!updatedBranch) {
      return res.status(404).json({ message: "Branch not found" });
    }

    res.status(200).json({ message: "Slots updated", updatedBranch });
  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to update slots", details: err.message });
  }
};

// DELETE a branch (used by super admin)
export const deleteBranch = async (req, res) => {
  try {
    const { branchUUID } = req.params;

    // Delete the branch by branchUUID
    const deletedBranch = await Branch.findOneAndDelete({ branchUUID });

    if (!deletedBranch) {
      return res.status(404).json({ message: "Branch not found" });
    }

    res.status(200).json({ message: "Branch deleted successfully" });
  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to delete branch", details: err.message });
  }
};
