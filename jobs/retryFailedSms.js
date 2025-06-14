import FailedSMS from "../models/FailedSMS.js";
import SMSLog from "../models/SMSLog.js";
import { sendSMS } from "../utils/smsService.js";
import { sendMail } from "../utils/emailService.js";

const MAX_RETRIES = 3;

export async function retryFailedSMS() {
  const failedMessages = await FailedSMS.find({
    status: "pending",
    retryCount: { $lt: MAX_RETRIES },
  });

  for (const sms of failedMessages) {
    try {
      // Retry sending SMS
      await sendSMS(sms.number, sms.message, false); // Don't log again

      // Mark FailedSMS as successful
      sms.status = "success";
      sms.lastTriedAt = new Date();
      await sms.save();

      // Update corresponding SMSLog to 'sent' if desired
      // Optional: Uncomment below if you want to mark SMSLog as "sent" after successful retry
      
      if (sms.smsLogRef) {
        await SMSLog.findByIdAndUpdate(sms.smsLogRef, { status: "sent", error: null });
      }
      

    } catch (err) {
      // Retry failed — update retry count and error
      sms.retryCount++;
      sms.lastTriedAt = new Date();
      sms.error = err.message;

      if (sms.retryCount >= MAX_RETRIES) {
        // Delete FailedSMS entry
        await FailedSMS.deleteOne({ _id: sms._id });

        // Update SMSLog to status 'failed'
        if (sms.smsLogRef) {
          await SMSLog.findByIdAndUpdate(
            sms.smsLogRef,
            { status: "failed", error: sms.error }
          );
        }

        // Send admin alert
        await sendMail(
          process.env.ADMIN_ALERT_EMAIL,
          `SMS permanently failed to ${sms.number}`,
          `Failed to send SMS after ${MAX_RETRIES} retries.`,
          `<p>Failed to send SMS to <b>${sms.number}</b>: ${err.message}</p>`
        );
      } else {
        // Save intermediate retry state
        await sms.save();
      }
    }
  }
}
