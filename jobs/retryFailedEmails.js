import FailedEmail from "../models/FailedEmail.js";
import EmailLog from "../models/EmailLog.js";
import { sendMail } from "../utils/emailService.js";

const MAX_RETRIES = 3;

export async function retryFailedEmails() {
  const failedEmails = await FailedEmail.find({
    status: "pending",
    retryCount: { $lt: MAX_RETRIES },
  });

  for (const email of failedEmails) {
    try {
      await sendMail(email.to, email.subject, email.text, email.html, false); // 👈 No logging

      // Update log to sent
      if (email.logId) {
        await EmailLog.findByIdAndUpdate(email.logId, { status: "sent" });
      }

      // Cleanup
      await FailedEmail.findByIdAndDelete(email._id);
    } catch (err) {
      email.retryCount++;
      email.lastTriedAt = new Date();
      email.error = err.message;

      if (email.retryCount >= MAX_RETRIES) {
        email.status = "failed";

        // Update main log to failed
        if (email.logId) {
          await EmailLog.findByIdAndUpdate(email.logId, { status: "failed" });
        }

        // Notify admin (optional)
        try {
          await sendMail(
            process.env.ADMIN_ALERT_EMAIL,
            `Email permanently failed to ${email.to}`,
            `Failed to send email after ${MAX_RETRIES} retries.`,
            `<p>Failed to send email to <b>${email.to}</b>: ${err.message}</p>`,
            false // Prevent logging the alert email
          );
        } catch (alertErr) {
          console.error("Failed to alert admin:", alertErr.message);
        }

        // Cleanup
        await email.deleteOne();
      } else {
        await email.save();
      }
    }
  }
}
