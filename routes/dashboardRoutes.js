import express from "express";
<<<<<<< HEAD
import { dashboard, getUserDashboard,  getBranchMonthlyRevenue,
  getBookingSummary,
  getGuestMetrics,
  getPaymentModeSplit,
  getUpcomingBookings,
  getDailyRevenue, } from "../controllers/dashboard.js";
=======
import { dashboard, getUserDashboard, topBranches, topSlots } from "../controllers/dashboard.js";
>>>>>>> 8e11a6ba8dcdb70c4a41dd52337a538b977df1b1
import { authenticate } from "../middleware/authenticate.js";

const router = express.Router();

router.get('/dashboard/:branchUUID', authenticate, dashboard);
<<<<<<< HEAD
router.get('/userdashboard/:userId', authenticate, getUserDashboard)
//Bhanwi  Branch Admin Dashboard APIs
router.get("/branch-revenue", getBranchMonthlyRevenue);
router.get("/booking-summary", getBookingSummary);
router.get("/guest-metrics", getGuestMetrics);
router.get("/payment-mode", getPaymentModeSplit);
router.get("/upcoming-bookings", getUpcomingBookings);
router.get("/daily-revenue", getDailyRevenue);

export default router;

=======
router.get('/userdashboard/:userId', authenticate, getUserDashboard);
router.get('/topbranches',authenticate, topBranches);
router.get('/topslots', authenticate, topSlots);
>>>>>>> 8e11a6ba8dcdb70c4a41dd52337a538b977df1b1

