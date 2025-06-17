import express from "express";
import nodemailer from "nodemailer";
import { generateOtp } from "../utils/otpGenerator.js";
import { sendResetPasswordCode } from "../services/verficationService.js";
import { sendSMS } from "../utils/smsService.js";
import emailTemplates from "../utils/emailTemplates.js";
import { sendMail } from "../utils/emailService.js";
import { smsTemplates } from "../utils/smsTemplates.js";

const router = express.Router();

// Route to test OTP email
router.post("/otp", async (req, res) => {
  const { email } = req.body;
  console.log(req.body);
  // const otp = generateOtp();
  try {
    const { subject, text, html } = emailTemplates.otp("Bhanwi", 1111);
    await sendMail(email, subject, text, html);
    res.json({ message: "OTP email sent successfully." });
  } catch (err) {
    res.status(500).json({ error: "Failed to send OTP email." });
  }
});

// Route to test booking confirmation email
router.post("/booking", async (req, res) => {
  const { email } = req.body;
  const name = "John Doe";
  const bookingId = "B123456";
  const branch = "Rajapur";
  const date = "2025-06-06";
  const time = "7:00 PM";

  try {
    const { subject, text, html } = emailTemplates.bookingConfirmation(
      name,
      bookingId,
      branch,
      date,
      time
    );
    await sendMail(email, subject, text, html);
    res.json({ message: "Booking email sent." });
  } catch (err) {
    res.status(500).json({ error: "Failed to send booking email." });
  }
});

// Route to test cancellation email
// router.post("/cancellation", async (req, res) => {
//   const data = {
//     email: req.body.email,
//     name: "John Doe",
//     bookingId: "B123456",
//     date: "2025-06-06",
//     time: "7:00 PM",
//   };
//   try {
//     await sendCancellationEmail(data);
//     res.json({ message: "Cancellation email sent." });
//   } catch (err) {
//     res.status(500).json({ error: "Failed to send cancellation email." });
//   }
// });

router.post("/send-otp-sms", async (req, res) => {
  const { phone } = req.body;

  if (!phone) {
    return res
      .status(400)
      .json({ success: false, message: "Phone number is required" });
  }

  try {
    await sendSMS(phone, smsTemplates.otpVerification(1212));
    // TODO: Save OTP in DB or temporary storage for later verification
    // console.log(`OTP sent to ${phone}: ${otp}`);

    res.status(200).json({ success: true, message: "OTP sent via SMS" });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to send SMS",
      error: error.message,
    });
  }
});

router.post("/send-reset-code", async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone)
      return res.status(400).json({ error: "Phone number is required" });

    const code = await sendResetPasswordCode(phone);
    res.status(200).json({ message: "Verification code sent", code }); // you can hide `code` in prod
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
