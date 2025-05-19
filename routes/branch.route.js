import express from "express";
import {
  createBranch,
  getBranches,
  getBranchByUUID,
  updateBranchInfo,
  getAllBranchesBasicInfo,
  deleteBranch,
  createBranchWithSecretsAndSlots
} from "../controllers/branchController.js";

// import { authorize } from "../middleware/auth.js";
import { authenticate } from "../middleware/authenticate.js";

const router = express.Router();

// Super Admin creates branch
router.post("/", authenticate, createBranch);

router.post("/create", createBranchWithSecretsAndSlots);

// Anyone logged in can view branches
router.get("/", getBranches);

// Get a branch by UUID
router.get("/:branchUUID", getBranchByUUID); // Fetch branch by UUID

router.put("/:branchUUID", authenticate, updateBranchInfo);

//to get only name and contact of branches
router.get(
  "/basic-info",
  authenticate,
  // authorize("admin", "restaurant"),
  getAllBranchesBasicInfo
);

router.delete( "/:branchUUID",
  // Only admin should be allowed to delete
  deleteBranch
);

export default router;

// authorize("admin"),
