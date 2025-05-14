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
<<<<<<< HEAD
router.post("/", createBranch);
=======
router.post("/", authenticate, authorize("admin"), createBranch);
>>>>>>> ec69ad846480aca49f733a68b9755b78e0959c4b

// Anyone logged in can view branches
router.get("/", getBranches);

<<<<<<< HEAD
//to get only name and contact of branches
router.get("/basic-info", getAllBranchesBasicInfo);
=======
//to get only name and ontact of branches
router.get(
  "/branches/basic-info",
  authenticate,
  authorize("admin", "restaurant"),
  getAllBranchesBasicInfo
);
>>>>>>> ec69ad846480aca49f733a68b9755b78e0959c4b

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

// Use export default instead of module.exports
export default router;
