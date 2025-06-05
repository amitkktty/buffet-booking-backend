import express from "express";
import {
  dashboard,
  getUserDashboard,
  getBranchMonthlyRevenue,
  getBookingSummary,
  getGuestMetrics,
  getPaymentModeSplit,
  getUpcomingBookings,
  getDailyRevenue,
  topBranches,
  topSlots,
  getMonthlyBookings,
  getMonthlyRevenue,
  piechart,
} from "../controllers/dashboard.js";

import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = express.Router();

// pallavi dashboard routes
router.get(
  "/dashboard/:branchUUID",
  authenticate,
  authorize(["admin", "branch"]),
  dashboard
);
router.get(
  "/userdashboard/:userId",
  authenticate,
  // authorize(["user"]),
  getUserDashboard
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
router.get("/userdashboard/:userId", authenticate, getUserDashboard);

export default router;
