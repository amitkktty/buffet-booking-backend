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
  authorize(["user"]),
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
router.get("/branch-revenue", authorize(["admin", "branch"]), getBranchMonthlyRevenue);
router.get("/booking-summary",authorize(["admin", "branch"]), getBookingSummary);
router.get("/guest-metrics",authorize(["admin", "branch"]), getGuestMetrics);
router.get("/payment-mode",authorize(["admin", "branch"]), getPaymentModeSplit);
router.get("/upcoming-bookings",authorize(["admin", "branch"]), getUpcomingBookings);
router.get("/daily-revenue",authorize(["admin", "branch"]), getDailyRevenue);
router.get("/dashboard/revenue",authorize(["admin", "branch"]), getMonthlyRevenue); //year
router.get("/dashboard/bookings",authorize(["admin", "branch"]), getMonthlyBookings); //year
//Bhanwi's routes end here
router.get("/topbranches", authenticate,authorize(["admin", "branch"]), topBranches);
router.get("/topslots", authenticate,authorize(["admin", "branch"]), topSlots);
router.get("/userdashboard/:userId", authenticate, getUserDashboard);

export default router;
