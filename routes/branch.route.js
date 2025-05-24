import express from "express";
import {
  createBranch,
  getBranches,
  getBranchByUUID,
  updateBranchInfo,
  getAllBranchesBasicInfo,
  deleteBranch,
  uploadBranchPhoto, 
  updateBranchAllDetails,
} from "../controllers/branchController.js"; 
import upload from '../middleware/upload.js';

// import { authorize } from "../middleware/auth.js";
import { authenticate } from "../middleware/authenticate.js";

const router = express.Router();

// Super Admin creates branch
router.post("/", authenticate, upload.single('displayPhoto'), createBranch);

// Anyone logged in can view branches
router.get("/", getBranches);

//to get only name and contact of branches
router.get("/basic-info", authenticate, getAllBranchesBasicInfo);

// Get a branch by UUID
router.get("/:branchUUID", getBranchByUUID); // Fetch branch by UUID

router.put("/:branchUUID", authenticate, upload.single('displayPhoto'), updateBranchAllDetails);

router.delete( "/:branchUUID",
  // Only admin should be allowed to delete
  deleteBranch
);

router.post('/uploadPhoto/:branchUUID', upload.single('displayPhoto'), uploadBranchPhoto);

export default router;

// authorize("admin"),
