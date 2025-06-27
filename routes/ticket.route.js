import express from "express";
import {
  createTicket,
  getUserTickets,
  getBranchTickets,
  getAdminTickets,
  respondToTicket,
} from "../controllers/ticketController.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = express.Router();

// User routes
router.post("/", authenticate,   authorize(["user"]), createTicket);
router.get("/my-tickets", authenticate,   authorize(["user"]), getUserTickets);

// Branch routes
router.get("/branch", authenticate,   authorize(["branch"]), getBranchTickets);

// Admin routes
router.get("/admin", authenticate,   authorize(["admin"]), getAdminTickets);

// Common responder route
router.post("/:ticketId/respond", authenticate, respondToTicket);

export default router;
