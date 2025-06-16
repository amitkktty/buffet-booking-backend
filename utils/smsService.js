import dotenv from "dotenv";
dotenv.config();
import axios from "axios";
import SMSLog from "../models/SMSLog.js";
import FailedSMS from "../models/FailedSMS.js";

const API_KEY = process.env.SHISH_API_KEY; // yceCCQ0zulxSE610
const SENDER_ID = process.env.SHISH_SENDER_ID; // STILAL
const BASE_URL = "http://sms.shishtechnology.com/vb/apikey.php";

export async function sendSMS(number, message, shouldLog = false) {
  try {
    const encodedMsg = encodeURIComponent(message);
    const url = `${BASE_URL}?apikey=${API_KEY}&senderid=${SENDER_ID}&number=${number}&message=${encodedMsg}`;
    console.log("Final SMS URL:", url);
    const response = await axios.get(url);
    console.log("SMS API response:", response.data);

    if (response.data.status === "false") {
      throw new Error(`SMS API Error: ${response.data.description}`);
    }

    console.log(`SMS sent to ${number}`);

    // Only log if shouldLog is true
    if (shouldLog) {
      await SMSLog.create({ number, message, status: "sent" });
    }

    return response.data;
  } catch (error) {
    console.error(`SMS failed to ${number}:`, error.message);

    // Only log failures if shouldLog is true
    if (shouldLog) {
      try {
        const logEntry = await SMSLog.create({
          number,
          message,
          status: "pending",
          error: error.message,
        });

        await FailedSMS.create({
          number,
          message,
          error: error.message,
          status: "pending",
          retryCount: 0,
          smsLogRef: logEntry._id, //use reference
        });
      } catch (logError) {
        console.error("Failed to log SMS failure:", logError.message);
      }
    }

    throw new Error("SMS sending failed");
  }
}
