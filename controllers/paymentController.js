import crypto from "crypto";
import Razorpay from "razorpay";
import Booking from "../models/userBooking.js";
import BranchSecret from "../models/BranchSecret.js"; // New schema
import PaymentHistory from "../models/paymentHistory.js";
import {
  adminSockets,
  branchSockets,
  getIO,
  notifyAllAdmins,
  notifyBranchSockets,
  userSockets,
} from "../middleware/sockets.js";
import { sendSMS } from "../utils/smsService.js";
import { sendMail } from "../utils/emailService.js";
import { smsTemplates } from "../utils/smsTemplates.js";
import emailTemplates from "../utils/emailTemplates.js";
import Branch from "../models/Branch.js";
import { convertTimeRangeTo12Hour } from "../utils/convertTimeto12HrFormat.js";

// Step A: Create Razorpay Order (Per-Branch)
export const createOrder = async (req, res) => {
  try {
    const { amount, branchUUID } = req.body;

    if (!amount || amount <= 0 || !branchUUID) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid amount or branchUUID" });
    }

    const branchSecret = await BranchSecret.findOne({ branchUUID });
    if (!branchSecret) {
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

    const order = await razorpay.orders.create(options);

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
    } = req.body;

    const branchUUID = bookingData.branchUUID;

    if (!branchUUID) {
      return res
        .status(400)
        .json({ success: false, message: "Missing branchUUID" });
    }

    const branchSecret = await BranchSecret.findOne({ branchUUID });
    if (!branchSecret) {
      return res
        .status(404)
        .json({ success: false, message: "Branch secret credentials not found" });
    } 

    // Validate Razorpay signature
    const generatedSignature = crypto
      .createHmac("sha256", branchSecret.razorpaySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const isValid = generatedSignature === razorpay_signature;

    // Save payment record (regardless of success/failure)
    const paymentRecord = new PaymentHistory({
      bookingId: bookingData.id, // using UUID
      userId: bookingData.userId,
      branchUUID,
      amount: bookingData.amount,
      paidAmount: isValid ? bookingData.paidAmount : 0,
      txnId: razorpay_payment_id || null,
      status: isValid ? "success" : "failed",
    });

    await paymentRecord.save();

    // Find booking using UUID
    const booking = await Booking.findOne({ id: bookingData.id }); // use UUID field
    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    // Push payment UUID, not Mongo _id
    booking.payments.push(paymentRecord.id);
    booking.isInfoCompleted = true;
    booking.isOnline = bookingData.isOnline === "yes";
    if(booking.isOnline === false){
      booking.bookingStatus = "confirmed";
    }
    await booking.save(); // triggers isInfoCompleted pre-save hook

    // Get branch details for notifications
    const branch = await Branch.findOne({ branchUUID });
    if (!branch) {
      throw new Error("Branch not found");
    }

    // Send SMS notification for successful payment
    if (isValid) {
      // Convert time to 12-hour format
      const formattedTimeSlot = convertTimeRangeTo12Hour(booking.timeSlot);

      // Send SMS notification
      try {
        const smsMessage = smsTemplates.bookingConfirmation(
          branch.name,
          booking.adult + (booking.child || 0),
          new Date(booking.bookingDate).toLocaleDateString(),
          formattedTimeSlot,
          branch.contact
        );
        const smsResult = await sendSMS(booking.phone, smsMessage, true); // Enable logging for payment confirmations
        if (smsResult === false) {
          console.error(`SMS sending failed for payment ${paymentRecord.id}`);
        } else {
          console.log(`SMS sent successfully for payment ${paymentRecord.id}`);
        }
      } catch (smsError) {
        console.error(
          `Error in SMS sending process for payment ${paymentRecord.id}:`,
          smsError.message
        );
      }
    }

    // Send email if user has email
    if (booking.email) {
      try {
        const emailContent = emailTemplates.bookingConfirmation(
          booking.name,
          booking.id,
          branch.name,
          new Date(booking.bookingDate).toLocaleDateString(),
          formattedTimeSlot
        );
        await sendMail(
          booking.email,
          emailContent.subject,
          emailContent.text,
          emailContent.html,
          true // Enable logging for payment confirmations
        );
        console.log(`Email sent successfully to ${booking.email}`);
      } catch (emailError) {
        console.error(
          `Failed to send email to ${booking.email}:`,
          emailError.message
        );
      }
    }

    // Get Socket.IO instance

    // Prepare notification message
    const notification = {
      message: `Booking ${booking.id} has been created.`,
      data: {
        booking,
        paymentHistory: paymentRecord,
      },
    };

    notifyBranchSockets(booking.branchUUID, "bookingCreated", notification);
    notifyAllAdmins("notificationAdmin", notification);

    return res.status(200).json({
      success: true,
      message: isValid ? "Payment verified" : "Payment failed but recorded",
      paymentHistoryId: paymentRecord,
      booking,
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
