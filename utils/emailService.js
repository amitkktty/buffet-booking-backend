import nodemailer from "nodemailer";
import EmailLog from "../models/EmailLog.js";
import FailedEmail from "../models/FailedEmail.js";
import dotenv from "dotenv";
dotenv.config();

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST, // e.g., smtp.mailgun.org, smtp.sendgrid.net
  port: process.env.SMTP_PORT, // Usually 465 (SSL) or 587 (TLS)
  secure: process.env.SMTP_SECURE === "true", // true for 465, false for 587
  auth: {
    user: process.env.SMTP_USER, // SMTP username
    pass: process.env.SMTP_PASS, // SMTP password
  },
  tls: {
    rejectUnauthorized: false,
  },
  family: 4, // Forces IPv4
});

transporter.verify((err, success) => {
  if (err) {
    console.error("SMTP config test failed:", err.message);
  } else {
    console.log("SMTP config looks good. Ready to send emails.");
  }
});

/**
 * Send an email and log the outcome.
 * If fails, save to FailedEmail collection with status 'pending'.
 */
export async function sendMail(to, subject, text, html, shouldLog = false) {
  const mailOptions = {
  from: `"Shantilal's Buffet" <${process.env.EMAIL_USER}>`,
  to,
  subject,
  text: text || html.replace(/<[^>]*>/g, ""),
  html,
};


  let emailLog = null;

  try {
    const result = await transporter.sendMail(mailOptions);
    console.log("Email send result:", result);

    // Only log if shouldLog is true
    if (shouldLog) {
      emailLog = await EmailLog.create({ to, subject, status: "sent" });
    }

    console.log(`Email sent to ${to}`);
  } catch (error) {
    console.error(`Email sending failed to ${to}:`, error.message);

    // Only log failures if shouldLog is true
    if (shouldLog) {
      emailLog = await EmailLog.create({ to, subject, status: "pending" });

      await FailedEmail.create({
        to,
        subject,
        text,
        html,
        error: error.message,
        status: "pending",
        retryCount: 0,
        logId: emailLog._id,
      });
    }

    throw error;
  }
}
