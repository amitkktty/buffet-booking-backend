import express from "express";
import { dashboard, getUserDashboard, topBranches, topSlots } from "../controllers/dashboard.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = express.Router();

router.get('/dashboard/:branchUUID', authenticate, authorize(["branch", "admin"]), dashboard);
router.get('/userdashboard/:userId', authenticate, authorize(["branch", "user", "admin"]), getUserDashboard);
router.get('/topbranches',authenticate, authorize(["admin"]), topBranches);
router.get('/topslots', authenticate, authorize(["branch", "admin"]), topSlots);

export default router;