import UserModel from "../models/userRegister.js";
import bcrypt from "bcryptjs";

export const sendVerificationCode = async (phone) => {
  const user = await UserModel.findOne({ phone });
  if (!user) throw new Error("User not found");
  

  const code = "1234";
  user.verificationCode = code;
  user.verificationCodeExpire = Date.now() + 10 * 60 * 1000;
  await user.save();
  console.log("Code saved:", user.verificationCode);
  return code;
};

export const verifyCode = async ({ phone, code, purpose, newPassword }) => 
  {
  const user = await UserModel.findOne({ phone });
  if (!user) 
    throw new Error("User not found");
  if (!user.verificationCode) 
    throw new Error("No code found for this user");

  console.log('verifyCode123',`${user.verificationCode}` !== `${code}`)
  console.log('verifyCode123',`${user.verificationCode}`)
  console.log( `${code}`)
  if (`${user.verificationCode}` !== `${code}`) 
    throw new Error("Invalid code");
  if (Date.now() > user.verificationCodeExpire) 
    throw new Error("Code expired");

  if (purpose === "verifyOtp") {
    user.isVerified = true;
  } else if (purpose === "resetPassword") {
    if (!newPassword) 
      throw new Error("New password required");
    const hashed = await bcrypt.hash(newPassword, 10);
    user.password = hashed;
  }

  user.verificationCode = undefined;
  user.verificationCodeExpire = undefined;
  await user.save();
};
