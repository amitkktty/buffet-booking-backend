const express = require("express");
const router = express.Router();
const {
  createBranch,
  getBranches,
  updateBranchSlots,
  getBranchByUUID,  // Added the route to fetch branch by UUID
} = require("../controllers/branchController");
const { authenticate, authorize } = require("../middleware/auth");

// Super Admin creates branch
router.post("/", authenticate, authorize("super_admin"), createBranch);

// Anyone logged in can view branches
router.get("/", authenticate, getBranches);

// Get a branch by UUID
router.get("/:branchUUID", authenticate, getBranchByUUID);  // Fetch branch by UUID

// Branch admin or super admin can update slots
router.put("/:branchUUID/slots", authenticate, authorize("super_admin", "branch_admin"), updateBranchSlots);

module.exports = router;

