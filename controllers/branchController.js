import Branch from "../models/Branch.js";

// CREATE a new branch (super admin only)
export const createBranch = async (req, res) => {
  try {
    const { name, authorizedPerson, address, locality, city, state, pin, contact, email, password, mapLink, slots } = req.body;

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
      password,   // Ensure password is hashed before storing (use bcrypt or similar)
      mapLink, 
      slots 
    });

    await branch.save();
    res.status(201).json({ message: "Branch created", branch });
  } catch (err) {
    res.status(500).json({ error: "Failed to create branch", details: err.message });
  }
};

// GET all branches
export const getBranches = async (req, res) => {
  try {
    const branches = await Branch.find();
    res.json(branches);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch branches", details: err.message });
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
    res.status(500).json({ error: "Failed to fetch branch", details: err.message });
  }
};

// UPDATE branch slots (used by admins)
export const updateBranchSlots = async (req, res) => {
  try {
    const { branchUUID } = req.params;  // Use branchUUID instead of _id
    const { slots } = req.body;

    // Find the branch by branchUUID and update the slots
    const updatedBranch = await Branch.findOneAndUpdate(
      { branchUUID },  // Use branchUUID to find the branch
      { slots },
      { new: true }
    );

    if (!updatedBranch) {
      return res.status(404).json({ message: "Branch not found" });
    }

    res.status(200).json({ message: "Slots updated", updatedBranch });
  } catch (err) {
    res.status(500).json({ error: "Failed to update slots", details: err.message });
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
    res.status(500).json({ error: "Failed to delete branch", details: err.message });
  }
};
