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
} from "../controllers/dashboard.js";
import { authenticate } from "../middleware/authenticate.js";

const router = express.Router();

router.get("/dashboard/:branchUUID", authenticate, dashboard);
router.get("/userdashboard/:userId", authenticate, getUserDashboard);
//Bhanwi  Branch Admin Dashboard APIs
router.get("/branch-revenue", getBranchMonthlyRevenue);
router.get("/booking-summary", getBookingSummary);
router.get("/guest-metrics", getGuestMetrics);
router.get("/payment-mode", getPaymentModeSplit);
router.get("/upcoming-bookings", getUpcomingBookings);
router.get("/daily-revenue", getDailyRevenue);
router.get("/dashboard/revenue/monthly",getMonthlyRevenue ); //year
router.get("/dashboard/bookings/monthly", getMonthlyBookings); //year
//Bhanwi's routes end here
router.get("/topbranches", authenticate, topBranches);
router.get("/topslots", authenticate, topSlots);

export default router;
