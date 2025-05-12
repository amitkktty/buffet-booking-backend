import express from "express";
import { createOrder, verifyPayment, markPaymentFailed } from "../controllers/paymentController.js";

const router = express.Router();

router.post("/order", createOrder);          // To create Razorpay order
router.post("/verify", verifyPayment);       // To verify Razorpay payment + create booking
router.post("/payment-failed", markPaymentFailed);


export default router;
