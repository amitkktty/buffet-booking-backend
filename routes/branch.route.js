import express from "express";
import {
  createBranch,
  getBranches,
  updateBranchSlots,
  getBranchByUUID,
  getAllBranchesBasicInfo,
  getAvailableSlotsByBranchUUID,
} from "../controllers/branchController.js";

import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();

// Super Admin creates branch
router.post("/", authenticate, authorize("super_admin"), createBranch);

// Anyone logged in can view branches
router.get("/", authenticate, getBranches);

//to get only name and ontact of branches
router.get(
  "/branches/basic-info",
  authenticate,
  authorize("super_admin", "branch_admin"),
  getAllBranchesBasicInfo
);

// Get a branch by UUID
router.get("/:branchUUID", authenticate, getBranchByUUID); // Fetch branch by UUID

router.get("/branches/:branchUUID/slots", getAvailableSlotsByBranchUUID);

// Branch admin or super admin can update slots
router.put(
  "/:branchUUID/slots",
  authenticate,
  authorize("super_admin", "branch_admin"),
  updateBranchSlots
);

// Use export default instead of module.exports
export default router;
