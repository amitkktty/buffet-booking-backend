import express from "express";
import { createOrder, verifyPayment, markPaymentFailed } from "../controllers/paymentController.js";
import { authenticate } from "../middleware/authenticate.js";

const router = express.Router();

router.post("/order", authenticate, createOrder);          // To create Razorpay order
router.post("/verify", authenticate, verifyPayment);       // To verify Razorpay payment + create booking
router.post("/payment-failed", authenticate, markPaymentFailed);



export default router;
