import express from "express";
import {
  createBranch,
  getBranches,
  updateBranchSlots,
  getBranchByUUID,
  getAllBranchesBasicInfo,
  getAvailableSlotsByBranchUUID,
  deleteBranch,
} from "../controllers/branchController.js";

import { authorize } from "../middleware/auth.js";
import { authenticate } from "../middleware/authenticate.js";

const router = express.Router();

// Super Admin creates branch
router.post("/", authenticate, authorize("admin"), createBranch);

// Anyone logged in can view branches
router.get("/", getBranches);

<<<<<<< HEAD
//to get only name and contact of branches
=======
//to get only name and ontact of branches
>>>>>>> 012411798fd58bf0aa7a34bc3e16550111270667
router.get(
  "/basic-info",
  authenticate,
  authorize("admin", "restaurant"),
  getAllBranchesBasicInfo
);

// Get a branch by UUID
router.get("/:branchUUID", getBranchByUUID); // Fetch branch by UUID

router.get("/:branchUUID/slots", getAvailableSlotsByBranchUUID);

// Branch admin or super admin can update slots
router.put(
  "/:branchUUID/slots",
  authenticate,
  authorize("admin", "restaurant"),
  updateBranchSlots
);

router.delete(
  "/:branchUUID",
 // Only admin should be allowed to delete
  deleteBranch
);

// Use export default instead of module.exports
export default router;
