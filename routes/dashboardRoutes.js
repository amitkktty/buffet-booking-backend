import express from "express";
import {
  dashboard,
  getBookingSummary,
  getBranchMonthlyRevenue,
  getDailyRevenue,
  getGuestMetrics,
  getMonthlyBookings,
  getMonthlyRevenue,
  getPaymentModeSplit,
  getUpcomingBookings,
  piechart,
  topBranches,
  topSlots,
} from "../controllers/dashboard.js";

import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = express.Router();
// Pallavi routes
router.get(
  "/dashboard",
  authenticate,
  authorize(["user", "branch", "admin"]),
  dashboard
);
router.get(
  "/topbranches",
  authenticate,
  authorize(["admin", "branch"]),
  topBranches
);
router.get("/topslots", authenticate, authorize(["admin", "branch"]), topSlots);
router.get(
  "/piechartData",
  authenticate,
  authorize(["admin", "branch"]),
  piechart
);
router.get("/topbranches", authenticate, authorize(["admin"]), topBranches);
router.get("/topslots", authenticate, authorize(["admin", "branch"]), topSlots);

//Bhanwi  Branch Admin Dashboard APIs
router.get("/branch-revenue", getBranchMonthlyRevenue);
router.get("/booking-summary", getBookingSummary);
router.get("/guest-metrics", getGuestMetrics);
router.get("/payment-mode", getPaymentModeSplit);
router.get("/upcoming-bookings", getUpcomingBookings);
router.get("/daily-revenue", getDailyRevenue);
router.get("/dashboard/revenue/monthly", getMonthlyRevenue); //year
router.get("/dashboard/bookings/monthly", getMonthlyBookings); //year
//Bhanwi's routes end here
router.get("/topbranches", authenticate, topBranches);
router.get("/topslots", authenticate, topSlots);

export default router;
