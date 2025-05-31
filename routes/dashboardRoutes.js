import express from "express";
import { dashboard, getUserDashboard } from "../controllers/dashboard.js";
import { authenticate } from "../middleware/authenticate.js";

const router = express.Router();

router.get('/dashboard/:branchUUID', authenticate, dashboard);
router.get('/userdashboard/:userId', authenticate, getUserDashboard)

export default router;