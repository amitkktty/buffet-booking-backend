import cron from "node-cron";
// scheduler/retryScheduler.js
import { retryFailedEmails } from "../jobs/retryFailedEmails.js";
import { retryFailedSMS } from "../jobs/retryFailedSMS.js";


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
