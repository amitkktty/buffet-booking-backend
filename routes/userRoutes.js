import express from "express";
import { 
    registerUser, 
    loginUser, 
    forgotPassword,
    updateUser, 
    deleteUser, 
    getAllUser, 
    getAllUserById,
    getprofile 
} from "../controllers/userController.js";

import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import upload from "../middleware/upload.js";

const router = express.Router();  
const userProfilePhoto = upload('user');

// Fixed paths first
router.post("/register", authenticate, registerUser);
router.post("/login", authenticate, loginUser);
router.post("/forgot-password", authenticate, forgotPassword);
router.put("/update/:id", authenticate, userProfilePhoto.single('profilePhoto'), updateUser);
router.get("/profile/:id", authenticate, getprofile);
router.get("/", authenticate, authorize(["admin"]), getAllUser);

// Dynamic routes last
router.get("/:id", authenticate, getAllUserById);
router.delete("/:id", authenticate, authorize(["admin"]), deleteUser);

export default router;
