import Branch from "../models/Branch.js";
import UserModel from "../models/userRegister.js";
import bcrypt from "bcryptjs";
import { generateOtp } from "../utils/otpGenerator.js";
import { smsTemplates } from "../utils/smsTemplates.js";
import { sendSMS } from "../utils/smsService.js";
import { sendMail } from "../utils/emailService.js";
import emailTemplates from "../utils/emailTemplates.js";

export const sendVerificationCode = async (req, res) => {
  const { phone } = req.body;
  console.log("body:", req.body);
  console.log("phone:", phone);

  try {
    
    const user = await UserModel.findOne({ phone });
    const branch = !user ? await Branch.findOne({ contact: phone }) : null;
    if (!user && !branch) {
      return res.status(404).json({
        success: false,
        message: "User or Branch not found",
      });
    }
    const code = generateOtp();
    const expireDate = new Date(Date.now() + 5 * 60 * 1000);

    try {
      await sendSMS(phone, smsTemplates.otpVerification(code));
    } catch (error) {
      throw new Error("Failed to send SMS: " + error.message);
    }

    if (user) {
      user.verificationCode = code;
      user.verificationCodeExpire = expireDate;
      await user.save();

      return res.status(200).json({
        success: true,
        message: "Verification code sent to user",
        expiredTime: expireDate.toISOString(),
      });
    }

    if (branch) {
      branch.verificationCode = code;
      branch.verificationCodeExpire = expireDate;
      await branch.save();

      return res.status(200).json({
        success: true,
        message: "Verification code sent to branch",
        expiredTime: expireDate.toISOString(),
      });
    }
  } catch (error) {
    console.error("Error sending verification code:", error.message);
    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

export const verifyCode = async (req, res) => {
  const { phone, code } = req.body;

  try {
    const user = await UserModel.findOne({ phone });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (
      user.verificationCode !== code ||
      !user.verificationCodeExpire ||
      new Date() > new Date(user.verificationCodeExpire)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification code",
      });
    }

    // Optionally reset the verification code after successful verification
    user.verificationCode = null;
    user.verificationCodeExpire = null;
    user.isVerified = true;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "User Verified Successful",
    });
  } catch (error) {
    console.error("Error verifying code:", error.message);
    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

export const sendResetPasswordCode = async (phone) => {
  const user = await UserModel.findOne({ phone });
  const branch = await Branch.findOne({ contact: phone });

  if (!user && !branch) throw new Error("User or Branch not found");

  const code = generateOtp();

  try {
    // Send SMS
    await sendSMS(phone, smsTemplates.otpVerification(code));

    // Send email if available
    const email = user?.email || branch?.email;
    if (email) {
      const emailContent = emailTemplates.otp(user?.name || branch?.name, code);
      await sendMail(
        email,
        emailContent.subject,
        emailContent.text,
        emailContent.html
      );
    }
  } catch (error) {
    throw new Error("Failed to send verification code: " + error.message);
  }

  if (user) {
    user.verificationCode = code;
    user.verificationCodeExpire = Date.now() + 10 * 60 * 1000;
    await user.save();
  } else if (branch) {
    branch.verificationCode = code;
    branch.verificationCodeExpire = Date.now() + 10 * 60 * 1000;
    await branch.save();
  }

  return code;
};

export const verifyResetCodeAndSetPassword = async ({
  phone,
  code,
  newPassword,
}) => {
  // Find User or Branch based on phone
  const user = await UserModel.findOne({ phone });
  const branch = await Branch.findOne({ contact: phone });

  const account = user || branch;

  if (!account) {
    throw new Error("User or Branch not found");
  }

  if (!account.verificationCode) {
    throw new Error("No verification code found");
  }
  if (Date.now() > account.verificationCodeExpire) {
    throw new Error("Verification code expired");
  }

  if (`${account.verificationCode}` !== `${code}`) {
    throw new Error("Invalid verification code");
  }

  // Set new password and update verification status

  if (user) {
    account.password = await bcrypt.hash(newPassword, 10);
    account.isVerified = true; // Optional: update only for user
  }
  if (branch) {
    account.password = newPassword;
  }

  // Clear verification code
  account.verificationCode = undefined;
  account.verificationCodeExpire = undefined;

  await account.save();

  return { success: true, message: "Password reset successfully" };
};
