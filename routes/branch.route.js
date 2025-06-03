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

import upload from "../middleware/upload.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = express.Router();
const branchPhotoUpload = upload("branch");

// Super Admin creates branch
router.post(
  "/",
  authenticate,
  // authorize(["admin"]),
  branchPhotoUpload.single("displayPhoto"),
  createBranch
);

// Anyone logged in can view branches
router.get("/", authenticate, authorize(["admin"]), getBranches);

// More specific routes BEFORE dynamic ones
router.get("/basic-info", authenticate, getAllBranchesBasicInfo);

router.post(
  "/uploadPhoto/:branchUUID",
  authenticate,
  authorize(["admin", "branch"]),
  branchPhotoUpload.single("displayPhoto"),
  uploadBranchPhoto
);

router.put(
  "/:branchUUID",
  authenticate,
  // authorize(["admin"]),
  branchPhotoUpload.single("displayPhoto"),
  updateBranchAllDetails
);

router.delete("/:branchUUID",
   authenticate, 
  //  authorize(["admin"]),
    deleteBranch);

// Place LAST: dynamic route
router.get(
  "/:branchUUID",
  authenticate,
  // authorize(["user", "admin", "branch"]),
  getBranchByUUID
);

export default router;
