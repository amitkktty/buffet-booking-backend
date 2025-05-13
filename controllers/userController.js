import User from "../models/user.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export const registerUser = async (req, res) => {
  try {
    const { userName, userPhone,  userPassword, userEmail} = req.body;

    const existingUser = await User.findOne({ userPhone });
    if (existingUser) return res.status(400).json({ error: "Phone already registered" });

    const hashedPassword = await bcrypt.hash(userPassword, 10);

    const newUser = new User({
      userName,
      userPhone,
      userEmail,
      userPassword: hashedPassword,
    });

    await newUser.save();

    res.status(201).json({ message: "User registered", user: newUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { userPhone, userPassword } = req.body;

    const user = await User.findOne({ userPhone });
    if (!user) return res.status(404).json({ error: "User not found" });

    const isMatch = await bcrypt.compare(userPassword, user.userPassword);
    if (!isMatch) return res.status(400).json({ error: "Invalid credentials" });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "1d" });

    res.json({ message: "Login successful", token, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const updateUser = async (req, res) => {
  try {
    const userId = req.user._id;
    const updatedData = req.body;

    if (updatedData.userPassword) {
      updatedData.userPassword = await bcrypt.hash(updatedData.userPassword, 10);
    }

    const updatedUser = await User.findByIdAndUpdate(userId, updatedData, { new: true });

    res.json({ message: "User updated", user: updatedUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// this can be access by admin only
export const getAdminData = (req, res) => {
  res.json({ message: "Welcome Admin!", user: req.user });
};
