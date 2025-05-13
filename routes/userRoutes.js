import express from "express";
import { registerUser, loginUser, updateUser, getAdminData } from "../controllers/userController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.put("/update", authenticate, updateUser);
router.get("/admin", authenticate, authorize("admin"), getAdminData);

export default router;
