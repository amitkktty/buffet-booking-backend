import express from "express";
import { 
    registerUser, 
    loginUser, 
    updateUser, 
    getAdminData,
    deleteUser, 
    getAllUser, 
    getAllUserById 
} from "../controllers/userController.js";

import { 
    authenticate, 
    authorize 
} from "../middleware/auth.js";

const router = express.Router();

router.post("/register",authenticate, registerUser);
router.post("/login",authenticate, loginUser);
router.put("/update", authenticate, updateUser);
router.get("/admin", authenticate, authorize("admin"), getAdminData);


router.delete("/", deleteUser);
router.get("/", getAllUser);
router.get("/:id", getAllUserById);

export default router;
