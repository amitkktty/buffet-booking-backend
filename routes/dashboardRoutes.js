import express from "express";
import { dashboard } from "../controllers/dashboard.js";
import { authenticate } from "../middleware/authenticate.js";

const router = express.Router();

router.get('/dashboard', authenticate, dashboard);

export default router;