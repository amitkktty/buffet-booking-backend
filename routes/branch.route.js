import express from "express";
import {
  createBranch,
  getBranches,
  getBranchByUUID,
  getAllBranchesBasicInfo,
  deleteBranch,
  uploadBranchPhoto, 
  updateBranchAllDetails,
} from "../controllers/branchController.js"; 

import upload from"../middleware/upload.js"

// import { authorize } from "../middleware/auth.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = express.Router();
const branchPhotoUpload = upload('branch');

// Super Admin creates branch
router.post("/", authenticate, authorize(['admin']), branchPhotoUpload.single('displayPhoto'), createBranch);

// Anyone logged in can view branches
router.get("/", authenticate, authorize(['admin']), getBranches);

//to get only name and contact of branches
router.get("/basic-info", authenticate, getAllBranchesBasicInfo);

// Get a branch by UUID
router.get("/:branchUUID", authorize(['admin', 'branch']), getBranchByUUID); // Fetch branch by UUID

router.put("/:branchUUID", authenticate, authorize(['admin']), branchPhotoUpload.single('displayPhoto'), updateBranchAllDetails);

router.delete( "/:branchUUID", authenticate, authorize(['admin']),
  // Only admin should be allowed to delete
  deleteBranch
);

router.post('/uploadPhoto/:branchUUID', authenticate, authorize(['admin', 'branch']), branchPhotoUpload.single('displayPhoto'), uploadBranchPhoto);

export default router;

