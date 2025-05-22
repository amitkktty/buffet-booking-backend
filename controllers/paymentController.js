import crypto from "crypto";
import Razorpay from "razorpay";
import Booking from "../models/userBooking.js";
import BranchSecret from "../models/BranchSecret.js"; // New schema

// Step A: Create Razorpay Order (Per-Branch)
export const createOrder = async (req, res) => {
  try {
    console.log("hit1");
    const { amount, branchUUID } = req.body;

    if (!amount || amount <= 0 || !branchUUID) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid amount or branchUUID" });
    }

    const branchSecret = await BranchSecret.findOne({ branchUUID });
    if (!branchSecret) {
      console.log("hit2");
      return res
        .status(404)
        .json({ success: false, message: "Branch payment config not found" });
    }

    const razorpay = new Razorpay({
      key_id: branchSecret.razorpayKey,
      key_secret: branchSecret.razorpaySecret,
    });

    const options = {
      amount: amount * 100, // in paisa
      currency: "INR",
      receipt: `rcpt_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    };
    console.log("hit3");
    const order = await razorpay.orders.create(options);
    console.log("hit4");
    res.status(200).json({
      success: true,
      order,
      razorpayKey: branchSecret.razorpayKey,
    });
  } catch (err) {
    console.error("Order creation failed:", err);
    res.status(500).json({
      success: false,
      message: "Order creation failed",
      error: err.message,
    });
  }
};

// Step B: Verify Payment Signature (Per-Branch)
export const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      bookingData,
      branchUUID,
    } = req.body;

    if (!branchUUID) {
      return res
        .status(400)
        .json({ success: false, message: "Missing branchUUID" });
    }

    const branchSecret = await BranchSecret.findOne({ branchUUID });
    if (!branchSecret) {
      return res
        .status(404)
        .json({ success: false, message: "Branch credentials not found" });
    }

    const generatedSignature = crypto
      .createHmac("sha256", branchSecret.razorpaySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (generatedSignature !== razorpay_signature) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid signature" });
    }

    const updatedBooking = await Booking.findByIdAndUpdate(
      bookingData._id,
      {
        "payment.status": "success",
        "payment.txnId": razorpay_payment_id,
        "payment.paidAmount": bookingData.payment.amount,
        "payment.dueAmount": 0,
        isOnline: true,
      },
      { new: true }
    );

    if (!updatedBooking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    res.status(200).json({
      success: true,
      message: "Payment verified",
      booking: updatedBooking,
    });
  } catch (err) {
    console.error("Payment verification error:", err);
    res.status(500).json({
      success: false,
      message: "Verification failed",
      error: err.message,
    });
  }
};

// Step C: Mark Payment as Failed
export const markPaymentFailed = async (req, res) => {
  try {
    const { bookingId } = req.body;

    const updated = await Booking.findByIdAndUpdate(
      bookingId,
      {
        "payment.status": "failed",
      },
      { new: true }
    );

    if (!updated) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    res.json({ success: true, message: "Payment marked as failed" });
  } catch (err) {
    console.error("Failed to mark payment as failed:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
