import cron from "node-cron";
import { retryFailedEmails } from "../jobs/retryFailedEmails.js";
import { retryFailedSMS } from "../jobs/retryFailedSms.js";
// scheduler/retryScheduler.js

// Every 5 minutes
cron.schedule("*/5 * * * *", async () => {
  console.log(`[${new Date().toISOString()}] Running retry jobs...`);
  try {
    await retryFailedEmails();
    await retryFailedSMS();
    console.log("Retry jobs completed.");
  } catch (err) {
    console.error("Error in retry jobs:", err);
  }
});
