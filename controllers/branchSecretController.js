import BranchSecret from '../models/BranchSecret.js';

// GET secrets by branchUUID
export const getSecretsByBranchUUID = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const secret = await BranchSecret.findOne({ branchUUID });

    if (!secret) {
      return res.status(404).json({
        status: 'error',
        data: null,
        message: 'Branch secret not found',
      });
    }

    res.status(200).json({
      status: 'success',
      data: secret,
      message: 'Branch secret retrieved successfully',
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      data: null,
      message: 'Server error',
    });
  }
};

// POST new secret
export const createBranchSecret = async (req, res) => {
  try {
    const { branchUUID, razorpayKey, razorpaySecret } = req.body;

    const exists = await BranchSecret.findOne({ branchUUID });
    if (exists) {
      return res.status(400).json({
        status: 'error',
        data: null,
        message: 'Secret already exists for this branch',
      });
    }

    const secret = new BranchSecret({ branchUUID, razorpayKey, razorpaySecret });
    await secret.save();

    res.status(201).json({
      status: 'success',
      data: secret,
      message: 'Branch secret created successfully',
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      data: null,
      message: 'Server error',
    });
  }
};

// PUT update secret
export const updateBranchSecret = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const updateData = req.body;

    const secret = await BranchSecret.findOneAndUpdate({ branchUUID }, updateData, { new: true });

    if (!secret) {
      return res.status(404).json({
        status: 'error',
        data: null,
        message: 'Branch secret not found',
      });
    }

    res.status(200).json({
      status: 'success',
      data: secret,
      message: 'Branch secret updated successfully',
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      data: null,
      message: 'Server error',
    });
  }
};

export const deleteBranchEntry = async (req, res) => {
  try {
    const { branchUUID } = req.params;
    const deletedBranchSecret = await Branch.findOneAndDelete({ branchUUID });

    if (!deletedBranchSecret) {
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
