import express from "express";
import { partialBooking } from "../controllers/bookingController.js";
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

const router = express.Router();

router.post("/register",authenticate, registerUser);
router.post("/login",authenticate, loginUser);
router.post("/forgot-password", authenticate, forgotPassword);

router.put("/update/:userId", authenticate, updateUser);

router.post('/partial', authenticate, partialBooking);

router.delete("/:id",authenticate, deleteUser);
router.get("/",authenticate, getAllUser);
router.get("/:id",authenticate, getAllUserById);

export default router;
