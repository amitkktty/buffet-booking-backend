import express from "express";
import { 
    registerUser, 
    loginUser, 
    forgotPassword,
    getUserByBranchId,
    updateUser, 
    deleteUser, 
    getAllUser, 
    getAllUserById,
    getprofile,
    changePassword,
  
    
} from "../controllers/userController.js";

import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import upload from "../middleware/upload.js";

const router = express.Router();  
const userProfilePhoto = upload('user');


router.post("/register", authenticate, registerUser);
router.post("/login", authenticate, loginUser);

router.post("/forgot-password", authenticate, forgotPassword);
router.post("/profile/change-password", authenticate, authorize(["admin","branch","user"]),changePassword);

router.get("/get-user", authenticate, authorize(["admin", "branch"]), getUserByBranchId);
router.put("/update/:id", authenticate, userProfilePhoto.single('profilePhoto'), updateUser);
router.get("/profile/:id", authenticate, getprofile);
router.get("/", authenticate, authorize(["admin","branch"]), getAllUser);

router.delete("/:id", authenticate, authorize(["admin"]), deleteUser);

router.get("/:id", authenticate, getAllUserById);


export default router;
