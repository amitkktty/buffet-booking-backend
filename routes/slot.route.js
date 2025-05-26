import express from "express";
import {
  getSlotsByBranch,
  getSlotById,
  createSlot,
  updateSlot,
  bulkUpdateSlots,
  deleteSlot,
} from "../controllers/slotController.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = express.Router();

// Get all slots for a branch (optional date range filtering)
router.get("/branch/:branchUUID", authenticate, getSlotsByBranch);

// Get a specific slot by slotUUID (branchUUID in query for safety)
router.get("/:slotUUID", authenticate, authorize(['admin', 'branch']), getSlotById);

// Create a new slot
router.post("/:branchUUID",authenticate, authorize(['admin', 'branch']), createSlot);

// Update a single slot by slotUUID
router.patch("/:slotUUID", authenticate, authorize(['admin', 'branch']), updateSlot);

// Bulk update slots for a branch
router.patch("/branch/:branchUUID", authenticate, authorize(['admin', 'branch']), bulkUpdateSlots);

// Delete a slot
router.delete("/:slotUUID", authenticate, authorize(['admin', 'branch']), deleteSlot);

export default router;
