import Branch from "../models/Branch.js";
import UserModel from "../models/userRegister.js";
import bcrypt from "bcryptjs";

export const sendVerificationCode = async (phone) => {
  const user = await UserModel.findOne({ phone });
  const branch = await Branch.findOne({ contact: phone });

  if (!user && !branch) throw new Error("User or Branch not found");

  const code = "1234";

  if (user) {
    user.verificationCode = code;
    user.verificationCodeExpire = Date.now() + 10 * 60 * 1000;
    await user.save();
    console.log("Code saved for user:", code);
  } else if (branch) {
    branch.verificationCode = code;
    branch.verificationCodeExpire = Date.now() + 10 * 60 * 1000;
    await branch.save();
    console.log("Code saved for branch:", code);
  }

  return code;
};

export const verifyCode = async ({ phone, code, purpose, newPassword }) => {
  const user = await UserModel.findOne({ phone });
  const branch = await Branch.findOne({ contact: phone });

  const account = user || branch;

  if (!account) throw new Error("User or Branch not found");
  if (!account.verificationCode) throw new Error("No code found");
  if (`${account.verificationCode}` !== `${code}`)
    throw new Error("Invalid code");
  if (Date.now() > account.verificationCodeExpire)
    throw new Error("Code expired");

  if (purpose === "verifyOtp") {
    account.isVerified = true;
  } else if (purpose === "resetPassword") {
    if (!newPassword) throw new Error("New password required");
    const hashed = await bcrypt.hash(newPassword, 10);
    if (user) {
      account.password = hashed;
    }
    if (branch) {
      account.password = newPassword;
    }
  }

  account.verificationCode = undefined;
  account.verificationCodeExpire = undefined;
  await account.save();
};
