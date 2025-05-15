import UserModel from "../models/userRegister.js";
import bcrypt from "bcryptjs";
// import jwt from "jsonwebtoken";

// user registration
export const registerUser = async (req, res) => {
  try {
    const { name, phone, password} = req.body;

    const existingUser = await UserModel.findOne({ phone });
    if (existingUser) return res.status(400).json({ message: "Phone already registered", error: error.message});

    // If user didn't provide password, generate a random one
    let plainPassword = password;
    if (!plainPassword) {
      plainPassword = `Pass-${Math.random().toString(36).slice(-4)}`;
    }
    const hashedPassword = await bcrypt.hash(plainPassword, 10);
    const newUser = new UserModel({
      name,
      phone,
      password: hashedPassword,
    });
    await newUser.save();
   res.status(201).json({ message: "User registered successfully", user: newUser, generatedPassword: password ? undefined : plainPassword });

  } catch (error) {
    res.status(500).json({message: "User Not Registered", error: error.message});
  }
};


// login user
export const loginUser = async (req, res) => {
  try {
    const { phone, password } = req.body;

    const user = await UserModel.findOne({ phone });
    if (!user) return res.status(404).json({ message: "User not found", error: error.message });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials", error: error.message });

    // const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: "1d" });

    res.json({ message: "Login successful", data: user });
  } catch (error) {
    res.status(500).json({message: "Login Unsuccessful", error: error.message} );
  }
};

// Send OTP
export const sendResetCode = async (req, res) => {
  try {
    const { phone } = req.body;
    const user = await UserModel.findOne({ phone });
    if (!user) return res.status(404).json({ message: "User not found", error: error.message });

    const resetCode = Math.floor(100000 + Math.random() * 900000); // 6-digit code
    user.resetCode = resetCode;
    user.resetCodeExpire = Date.now() + 10 * 60 * 1000; // 10 min expiry
    await user.save();

    // In real app: Send this via SMS
    res.json({ message: "Reset code sent to your phone", data: resetCode }); // Show resetCode for testing
  } catch (error) {
    res.status(500).json({ message: "Failed to send reset code", error: error.message });
  }
};

// Reset Password
export const resetPassword = async (req, res) => {
  try {
    const { phone, resetCode, newPassword } = req.body;

    const user = await UserModel.findOne({ phone });
    if (!user || user.resetCode !== parseInt(resetCode)) {
      return res.status(400).json({ message: "Invalid or expired reset code", error: error.message });
    }

    if (Date.now() > user.resetCodeExpire) {
      return res.status(400).json({ message: "Reset code expired", error: error.message });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    user.resetCode = undefined;
    user.resetCodeExpire = undefined;
    await user.save();

    res.json({ message: "Password reset successful" });
  } catch (error) {
    res.status(500).json({ message: "Could not reset password", error: error.message });
  }
};


// update user
export const updateUser = async (req, res) => {
  try {
    const userId = req.user.id;
    const updatedData = req.body;
    if (updatedData.password) {
      updatedData.password = await bcrypt.hash(updatedData.password, 10);
    }
    const updatedUser = await UserModel.findByIdAndUpdate(userId, updatedData, { new: true });
    res.json({ message: "User updated", user: updatedUser });
  } catch (error) {
    res.status(500).json({message: "Updation Failed", error: error.message });
  }
};

// this can be access by admin only
export const getAdminData = (req, res) => {
  res.json({ message: "Welcome Admin!", user: req.user });
};

// CRUD - delete user
export const deleteUser = async(req, res) => {
  const { id } = req.params;
  try {
    const userDelete = await UserModel.findOneAndDelete({ id });
    if (!userDelete)
    {
      return res.status(404).json({message: "User Not Found", error: error.message });
    }
    res.status(200).json({message: "User Delete Successfully"});
  } catch (error) {
    res.status(500).json({message: "Unable to delete User", error: error.message }); 
  }
}

// CRUD - get all user
 export const getAllUser = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = "", year, startDate, endDate } = req.query;
    let filter = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } }, 
        { email: { $regex: search, $options: "i" } }

      ];
    }  
    if (year) {
      const start = new Date(`${year}-01-01`);
      const end = new Date(`${parseInt(year) + 1}-01-01`);
      filter.createdAt = { $gte: start, $lt: end };
    }
    if (startDate && endDate) {
      filter.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }   
    const totalUsers = await UserModel.countDocuments(filter);
    const users = await UserModel.find(filter)
      .sort({ createdAt: -1 }) 
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.status(200).json({
      totalUsers,
      currentPage: parseInt(page),
      totalPages: Math.ceil(totalUsers / limit),
      users,
      error: error.message,
    });

  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};

// CRUD - get all user by id
export const getAllUserById = async (req, res) => {
  const { id } = req.params;
  try {
    const allUser = await UserModel.findOne({ id });
    if(!allUser)
    {
      return res.status(404).json({message: "Unable get User By ID", error: error.message });
    }
    res.status(200).json({message: "User Fetched Successfully By ID"});
    
  } catch (error) {
    res.status(500).json({message: "Unable to Fetch User By ID", error: error.message });
    
  }
}