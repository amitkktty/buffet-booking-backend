import express from "express";
import { 
    registerUser, 
    loginUser, 
    forgotPassword,
    updateUser, 
    deleteUser, 
    getAllUser, 
    getAllUserById 
} from "../controllers/userController.js";

import { 
    authenticate
} from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = express.Router();  

router.post("/register", authenticate, registerUser);
router.post("/login",authenticate, loginUser);
router.post("/forgot-password", authenticate, forgotPassword);

router.put("/update/:id", authenticate, updateUser);

router.delete("/:id",authenticate, authorize(["admin"]), deleteUser);
router.get("/",authenticate,authorize(["admin"]), getAllUser);
router.get("/:id",authenticate, getAllUserById);

export default router;
