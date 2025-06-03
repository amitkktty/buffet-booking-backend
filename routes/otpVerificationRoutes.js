import express from "express";
import {
  sendVerificationCode,
  verifyCode,
} from "../services/verficationService.js";
import { authenticate } from "../middleware/authenticate.js";


const router = express.Router();

router.post("/sendOtp", authenticate, sendVerificationCode );
router.post("/verifyOtp", authenticate, verifyCode);


export default router;   
