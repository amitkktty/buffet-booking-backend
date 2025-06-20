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
router.get("/branch-revenue",authenticate, authorize(["admin", "branch"]), getBranchMonthlyRevenue);
router.get("/booking-summary",authenticate, authorize(["admin", "branch"]), getBookingSummary);
router.get("/guest-metrics",authenticate, authorize(["admin", "branch"]), getGuestMetrics);
router.get("/payment-mode",authenticate, authorize(["admin", "branch"]), getPaymentModeSplit);
router.get("/upcoming-bookings",authenticate, authorize(["admin", "branch"]), getUpcomingBookings);
router.get("/daily-revenue",authenticate, authorize(["admin", "branch"]), getDailyRevenue);
router.get("/dashboard/revenue/monthly",authenticate, authorize(["admin", "branch"]), getMonthlyRevenue); //year
router.get("/dashboard/bookings/monthly",authenticate, authorize(["admin", "branch"]), getMonthlyBookings); //year
//Bhanwi's routes end here
router.get("/topbranches", authenticate, topBranches);
router.get("/topslots", authenticate, topSlots);

export default router;
