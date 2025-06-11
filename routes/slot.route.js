import express from "express";
import {
  getSlotsByBranch,
  getSlotById,
  createSlot,
  getSlotsByBranchByDate,
  updateSlot,
  bulkUpdateSlots,
  deleteSlot,
  generateGapSlots,
} from "../controllers/slotController.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = express.Router();

// Static branch-based routes FIRST
router.get("/branch/:branchUUID", authenticate, getSlotsByBranch);
router.patch(
  "/branch/:branchUUID",
  authenticate,
  // authorize(["admin", "branch"]),
  bulkUpdateSlots
);
router.get(
  "/generate-gap-slots",generateGapSlots
);
router.post(
  "/:branchUUID",
  authenticate,
  //  authorize(['admin', 'branch']),
  createSlot
);

// New route for single date fetch (no conflict)
router.get("/branch/:branchUUID/date", authenticate, getSlotsByBranchByDate);

// Dynamic slotUUID-based routes LAST
router.get(
  "/:slotUUID",
  authenticate,
  // authorize(["admin", "branch"]),
  getSlotById
);
router.patch(
  "/:slotUUID",
  authenticate,
  // authorize(["admin", "branch"]),
  updateSlot
);
router.delete(
  "/:slotUUID",
  authenticate,
  // authorize(["admin", "branch"]),
  deleteSlot
);



export default router;
