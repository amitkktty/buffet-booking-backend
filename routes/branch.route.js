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
router.post("/", createBranch);

// Anyone logged in can view branches
router.get("/", getBranches);

//to get only name and contact of branches
router.get("/basic-info", getAllBranchesBasicInfo);

// Get a branch by UUID
router.get("/:branchUUID", getBranchByUUID); // Fetch branch by UUID

router.get("/:branchUUID/slots", getAvailableSlotsByBranchUUID);

// Branch admin or super admin can update slots
router.put(
  "/:branchUUID/slots",
  authenticate,
  authorize("super_admin", "branch_admin"),
  updateBranchSlots
);

// Use export default instead of module.exports
export default router;
