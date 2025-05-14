import express from "express";
import { partialBooking } from "../controllers/bookingController.js";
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
    authenticate
} from "../middleware/authenticate.js";

const router = express.Router();

router.post("/register",authenticate, registerUser);
router.post("/login",authenticate, loginUser);
router.put("/update", authenticate, updateUser);
router.get("/admin", authenticate, getAdminData);
router.post('/partial', authenticate, partialBooking);

router.delete("/",authenticate, deleteUser);
router.get("/",authenticate, getAllUser);
router.get("/:id",authenticate, getAllUserById);

export default router;
