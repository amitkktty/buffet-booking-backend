import bcrypt from "bcryptjs";
import Branch from "../models/Branch.js";
import User from "../models/userRegister.js";
import { sendMail } from "../utils/emailService.js";
import emailTemplates from "../utils/emailTemplates.js";
import { generateOtp } from "../utils/otpGenerator.js";
import { sendSMS } from "../utils/smsService.js";
import { smsTemplates } from "../utils/smsTemplates.js";
import jwt from "jsonwebtoken";
import path from "path";
import ejs from "ejs";
import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const setCookies = (res, token) => {
  const isProduction = process.env.NODE_ENV === "production";

  res.cookie("reqToken", token, {
    httpOnly: false,
    secure: isProduction,
    sameSite: isProduction ? "None" : "Lax",
    maxAge: 2 * 60 * 24 * 60 * 1000,
  });
};

export const sendVerificationCode = async (req, res) => {
  const { phone } = req.body;

  try {
    const user = await User.findOne({ phone });
    const branch = !user ? await Branch.findOne({ contact: phone }) : null;
    if (!user && !branch) {
      return res.status(404).json({
        success: false,
        message: "User or Branch not found",
      });
    }
    const code = generateOtp();
    const expireDate = new Date(Date.now() + 10 * 60 * 1000);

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
  const { phone, code, data = false } = req.body;

  try {
    const user = await User.findOne({ phone });

    // Check both user and branch
    const branch = !user ? await Branch.findOne({ contact: phone }) : null;

    if (!user && !branch) {
      return res.status(404).json({
        success: false,
        message: "User and Branch not found",
      });
    }

    // Verification logic for User
    if (user) {
      const isCodeInvalid =
        user.verificationCode !== code ||
        !user.verificationCodeExpire ||
        new Date() > new Date(user.verificationCodeExpire);

      if (isCodeInvalid) {
        return res.status(400).json({
          success: false,
          message: "Invalid or expired verification code",
        });
      }

      // Update user as verified
      user.verificationCode = null;
      user.verificationCodeExpire = null;
      user.isVerified = true;
      await user.save();

      const response = {
        success: true,
        message: "User Verified Successfully",
      };

      if (data) {
        response.data = {
          id: user.id,
          name: user.name,
          phone: user.phone,
          role: user.role,
        };
        const payload = {
          id: user.id,
          role: user.role || "user",
        };
        const token = jwt.sign(payload, process.env.SECRET_KEY, {
          expiresIn: "2d",
        });
        setCookies(res, token);
      }

      return res.status(200).json(response);
    }

    // Verification logic for Branch
    if (branch) {
      const isCodeInvalid =
        branch.verificationCode !== code ||
        !branch.verificationCodeExpire ||
        new Date() > new Date(branch.verificationCodeExpire);

      if (isCodeInvalid) {
        return res.status(400).json({
          success: false,
          message: "Invalid or expired verification code",
        });
      }

      // Update branch as verified
      branch.verificationCode = null;
      branch.verificationCodeExpire = null;
      await branch.save();

      const response = {
        success: true,
        message: "Branch Verified Successfully",
      };

      if (data) {
        response.data = {
          id: branch.branchUUID,
          name: branch.name,
          phone: branch.contact,
          role: branch.role,
        };
        const payload = {
          id: branch.branchUUID,
          role: branch.role,
        };
        const token = jwt.sign(payload, process.env.SECRET_KEY, {
          expiresIn: "2d",
        });
        setCookies(res, token);
      }

      return res.status(200).json(response);
    }
  } catch (error) {
    console.error("Error verifying code:", error.message);
    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

export const sendResetPasswordCode = async (phone) => {
  const user = await User.findOne({ phone });
  const branch = await Branch.findOne({ contact: phone });

  if (!user && !branch) throw new Error("User or Branch not found");

  const code = generateOtp();
  try {
    // 1. Send SMS
    await sendSMS(phone, smsTemplates.otpVerification(code));
  } catch (err) {
    console.error("SMS sending failed:", err);
    throw new Error("Failed to send SMS: " + err.message);
  }

  // 2. Try email (optional)
  // let emailSent = false;
  // const email = user?.email || branch?.email;
  // if (email) {
  //   try {
  //     const emailContent = emailTemplates.otp(user?.name || branch?.name, code);
  //     await sendMail(email, emailContent.subject, emailContent.text, emailContent.html);
  //     emailSent = true;
  //   } catch (err) {
  //     console.error("Email sending failed:", err);
  //   }
  // }

  // 2. Send Email (if exists)
  let emailSent = false;
  const email = user?.email || branch?.email;
  const name = user?.name || branch?.name;

  if (email) {
    try {
      const templatePath = path.join(
        __dirname,
        "../views/emails/otpVerification.ejs"
      );

      const htmlContent = await ejs.renderFile(templatePath, {
        name,
        otp: code,
      });

      const subject = `Your OTP for Shantilal’s Foods`;
      const text = `Hi ${name}, your OTP is ${code}. It is valid for 10 minutes.`;

      await sendMail(email, subject, text, htmlContent, true);
      emailSent = true;
      console.log(`📩 OTP email sent to ${email}`);
    } catch (err) {
      console.error("Email sending failed:", err);
    }
  }

  // 3. Save verification code to user or branch
  if (user) {
    user.verificationCode = code;
    user.verificationCodeExpire = Date.now() + 10 * 60 * 1000;
    await user.save();
  } else if (branch) {
    branch.verificationCode = code;
    branch.verificationCodeExpire = Date.now() + 10 * 60 * 1000;
    await branch.save();
  }

  // 4. Now return the response
  return code;
};

export const verifyResetCodeAndSetPassword = async ({
  phone,
  code,
  newPassword,
}) => {
  // Find User or Branch based on phone
  const user = await User.findOne({ phone });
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
