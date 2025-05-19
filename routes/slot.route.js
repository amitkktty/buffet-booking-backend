import express from "express";
import {
  getSlotsByBranch,
  getSlotById,
  createSlot,
  updateSlot,
  bulkUpdateSlots,
  deleteSlot,
} from "../controllers/slotController.js";

const router = express.Router();

// Get all slots for a branch (optional date range filtering)
router.get("/branch/:branchUUID", getSlotsByBranch);

// Get a specific slot by slotUUID (branchUUID in query for safety)
router.get("/:slotUUID", getSlotById);

// Create a new slot
router.post("/:branchUUID", createSlot);

// Update a single slot by slotUUID
router.patch("/:slotUUID", updateSlot);

// Bulk update slots for a branch
router.patch("/branch/:branchUUID", bulkUpdateSlots);

// Delete a slot
router.delete("/:slotUUID", deleteSlot);

export default router;
