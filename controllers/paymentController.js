import razorpay from "../config/razorpayConfig.js";
import crypto from "crypto";
import Booking from "../models/userBooking.js";

// Step A: Create Razorpay Order
export const createOrder = async (req, res) => {
  try {
    const { amount } = req.body; // amount in INR

    const options = {
      amount: amount * 100, // Convert to paisa
      currency: "INR",
      receipt: `rcpt_${Math.floor(Math.random() * 10000)}`,
    };

    const order = await razorpay.orders.create(options);
    res.status(200).json({ success: true, order });
  } catch (err) {
    res.status(500).json({ success: false, message: "Order creation failed", error: err.message });
  }
};

// Step B: Verify Payment
export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingData } = req.body;

    // Generate signature
    const generatedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(razorpay_order_id + "|" + razorpay_payment_id)
      .digest("hex");

    if (generatedSignature !== razorpay_signature) {
      return res.status(400).json({ success: false, message: "Invalid signature" });
    }

    // Find the booking and update payment info
    const updatedBooking = await Booking.findByIdAndUpdate(bookingData._id, {
      "payment.status": "success",
      "payment.txnId": razorpay_payment_id,
      "payment.paidAmount": bookingData.payment.amount,
      "payment.dueAmount": 0, // Assuming full payment
      isOnline: true,
      isBookingConfirmed: true,
    }, { new: true });

    if (!updatedBooking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    res.status(200).json({ success: true, message: "Payment verified & booking confirmed", booking: updatedBooking });
  } catch (err) {
    res.status(500).json({ success: false, message: "Payment verification failed", error: err.message });
  }
};


// Step C: for failed payments

export const markPaymentFailed = async (req, res) => {
  try {
    const { bookingId } = req.body;

    const updated = await Booking.findByIdAndUpdate(bookingId, {
      "payment.status": "failed",
    }, { new: true });

    if (!updated) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    res.json({ success: true, message: "Payment marked as failed" });
  } catch (err) {
    console.error("Failed to mark payment as failed:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

