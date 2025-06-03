import express from "express";
import { dashboard, getUserDashboard, topBranches, topSlots } from "../controllers/dashboard.js";
import { authenticate } from "../middleware/authenticate.js";

const router = express.Router();

router.get('/dashboard/:branchUUID', authenticate, dashboard);
router.get('/userdashboard/:userId', authenticate, getUserDashboard);
router.get('/topbranches',authenticate, topBranches);
router.get('/topslots', authenticate, topSlots);

export default router;