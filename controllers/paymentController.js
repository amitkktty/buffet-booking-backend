import crypto from "crypto";
import Razorpay from "razorpay";
import Booking from "../models/userBooking.js";
import BranchSecret from "../models/BranchSecret.js"; // New schema
import PaymentHistory from "../models/paymentHistory.js";
import {
  adminSockets,
  branchSockets,
  emitSlotUpdateByDate,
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
import Slot from "../models/Slot.js";
import { formatToYMD } from "../utils/formatToYMD.js";
import path from "path";
import ejs from "ejs";
import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
      onlySavePayment = false,
    } = req.body;

    const branchUUID = bookingData.branchUUID;

    if (!branchUUID) {
      return res
        .status(400)
        .json({ success: false, message: "Missing branchUUID" });
    }

    const branchSecret = await BranchSecret.findOne({ branchUUID });
    if (!branchSecret) {
      return res.status(404).json({
        success: false,
        message: "Branch secret credentials not found",
      });
    }

    // Validate Razorpay signature
    const generatedSignature = crypto
      .createHmac("sha256", branchSecret.razorpaySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const isValid = generatedSignature === razorpay_signature;

    // Save payment record
    const paymentRecord = new PaymentHistory({
      bookingId: bookingData.id,
      userId: bookingData.userId,
      branchUUID,
      amount: bookingData.amount,
      paidAmount: isValid ? bookingData.paidAmount : 0,
      txnId: razorpay_payment_id || null,
      status: isValid ? "success" : "failed",
      isOnline: true,
    });

    await paymentRecord.save();

    // Update booking
    const booking = await Booking.findOne({ id: bookingData.id });
    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    booking.payments.push(paymentRecord.id);

    if (!onlySavePayment) {
      booking.isInfoCompleted = true;
      // booking.isOnline = bookingData.isOnline;
      console.log("bookingMode", booking.isOnline);
      console.log(booking);
      if (!booking.isOnline) {
        booking.bookingStatus = "confirmed";

        const slot = await Slot.findOne({
          slotUUID: bookingData.slotUUID,
        });

        const totalGuests = booking.adult + booking.child;

        const availableOnline = slot.availableTables - slot.totalOnlineBookings;
        const availableOffline =
          slot.totalTables -
          (slot.totalOnlineBookings + slot.totalOfflineBookings);

        if (bookingData.isOnline && availableOnline >= totalGuests) {
          slot.totalOnlineBookings += totalGuests;
        }
        if (!bookingData.isOnline && availableOffline >= totalGuests) {
          slot.totalOfflineBookings += totalGuests;
        }

        await slot.save();
        emitSlotUpdateByDate(
          booking.branchUUID,
          formatToYMD(booking.bookingDate),
          slot
        );
      }
    }
    await booking.save();

    // ==== CONTINUE for full processing ====

    const branch = await Branch.findOne({ branchUUID });
    if (!branch) {
      throw new Error("Branch not found");
    }

    // Send SMS (if valid payment)
    // if (isValid) {
    //   const formattedTimeSlot = convertTimeRangeTo12Hour(booking.timeSlot);
    //   try {
    //     const smsMessage = smsTemplates.bookingConfirmation(
    //       branch.name,
    //       booking.adult + (booking.child || 0),
    //       new Date(booking.bookingDate).toLocaleDateString("en-GB"),
    //       formattedTimeSlot,
    //       branch.contact
    //     );
    //     const smsResult = await sendSMS(booking.phone, smsMessage, true);
    //     if (!smsResult) {
    //       console.error(`SMS sending failed for payment ${paymentRecord.id}`);
    //     }
    //   } catch (smsError) {
    //     console.error(
    //       `Error in SMS sending process for payment ${paymentRecord.id}:`,
    //       smsError.message
    //     );
    //   }
    // }

    // Send SMS only if booking is confirmed (i.e., offline booking after valid payment)
    const isFreshOfflineBooking =
      isValid && !onlySavePayment && bookingData.isOnline === false;

    if (isFreshOfflineBooking) {
      const formattedTimeSlot = convertTimeRangeTo12Hour(booking.timeSlot);
      try {
        const smsMessage = smsTemplates.bookingConfirmation(
          branch.name,
          booking.adult + (booking.child || 0),
          new Date(booking.bookingDate).toLocaleDateString("en-GB"),
          formattedTimeSlot,
          branch.contact
        );
        const smsResult = await sendSMS(booking.phone, smsMessage, true);
        if (!smsResult) {
          console.error(` SMS sending failed for payment ${paymentRecord.id}`);
        }
      } catch (smsError) {
        console.error(
          ` SMS sending error for booking ${booking.id}:`,
          smsError.message
        );
      }
    }

    // Send email (if email present)
    // if (booking.email) {
    //   try {
    //     const emailContent = emailTemplates.bookingConfirmation(
    //       booking.name,
    //       booking.id,
    //       branch.name,
    //       new Date(booking.bookingDate).toLocaleDateString(),
    //       formattedTimeSlot
    //     );
    //     await sendMail(
    //       booking.email,
    //       emailContent.subject,
    //       emailContent.text,
    //       emailContent.html,
    //       true
    //     );
    //     console.log(`Email sent successfully to ${booking.email}`);
    //   } catch (emailError) {
    //     console.error(
    //       `Failed to send email to ${booking.email}:`,
    //       emailError.message
    //     );
    //   }
    // }

    if (isValid && booking.email) {
      try {
        const templatePath = path.join(
          __dirname,
          "../views/emails/paymentConfirmation.ejs"
        );

        const formattedTimeSlot = convertTimeRangeTo12Hour(booking.timeSlot);
        const dueAmount = bookingData.amount - bookingData.paidAmount;

        const emailData = {
          sitename: "Shantilal’s Foods",
          fullLogo: "https://booking.shantilalsfoods.com/logo.png",
          name: booking.name,
          bookingId: booking.id,
          branchName: branch.name,
          bookingDate: new Date(booking.bookingDate).toLocaleDateString(
            "en-GB"
          ),
          timeSlot: formattedTimeSlot,
          amount: bookingData.amount,
          paidAmount: bookingData.paidAmount,
          dueAmount: dueAmount,
          txnId: razorpay_payment_id || null,
        };

        // Always send payment confirmation
        const htmlContent = await ejs.renderFile(templatePath, emailData);

        await sendMail(
          booking.email,
          `Payment Confirmation - ${booking.id}`,
          `Hi ${booking.name}, your payment has been received.`,
          htmlContent,
          true
        );
        console.log(`📩 Payment confirmation email sent to ${booking.email}`);

        // Additionally send booking confirmation IF booking is offline
        const isFreshOfflineBooking =
          !onlySavePayment && bookingData.isOnline === false;

        if (isFreshOfflineBooking) {
          const bookingHtml = await ejs.renderFile(
            path.join(__dirname, "../views/emails/bookingConfirmation.ejs"),
            {
              ...emailData,
              subject: `Booking Confirmation - ${booking.id}`,
              text: `Hi ${booking.name}, your booking is confirmed.`,
            }
          );

          await sendMail(
            booking.email,
            `Booking Confirmation - ${booking.id}`,
            `Hi ${booking.name}, your booking is confirmed.`,
            bookingHtml,
            true
          );

          console.log(`📩 Booking confirmation email sent to ${booking.email}`);
        }
      } catch (emailError) {
        console.error(`❌ Email sending error:`, emailError.message);
      }
    }

    // ✅ STOP HERE if onlySavePayment is true
    if (onlySavePayment) {
      return res.status(200).json({
        success: true,
        message: "Payment Successfully",
        booking,
      });
    }

    // Notify via sockets
    const notification = {
      message: `Booking ${booking.id} has been created.`,
      data: {
        booking,
        paymentHistory: paymentRecord,
      },
    };

    if (isValid && !onlySavePayment) {
      if (booking.isOnline) {
        notifyBranchSockets(booking.branchUUID, "bookingCreated", notification);
      }
      notifyAllAdmins("notificationAdmin", notification);
    }

    return res.status(201).json({
      success: true,
      message: isValid ? "Payment Successfully" : "Payment failed",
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
