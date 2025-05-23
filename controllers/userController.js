import UserModel from "../models/userRegister.js";
import Branch from "../models/Branch.js";
import { verifyCode, sendVerificationCode } from "../services/verficationService.js";
import bcrypt from "bcryptjs";


// user registration
export const registerUser = async (req, res) => {
  try {
    const { name, phone, password} = req.body;

    const existingUser = await UserModel.findOne({ phone });
    if (existingUser) return res.status(400).json({ message: "Phone already registered"});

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
  const { phone, password } = req.body;

  try {
    let user = await UserModel.findOne({ phone });

    if (user) {
      const isMatch = await bcrypt.compare(password, user.password);
      if (isMatch) {
        return res.status(200).json({
          message: "User login successful",
          data: user,
        });
      } else {
        return res.status(401).json({ message: "Incorrect password" });
      }
    }
    let branch = await Branch.findOne({ contact: phone });

    if (branch) {
      const isMatch = await bcrypt.compare(password, branch.password);
      if (isMatch) {
        return res.status(200).json({
          message: "Branch login successful",
          data: {
          id: branch.branchUUID,
          name: branch.name,
          phone:branch.contact,
          role: branch.role || "branch"
          }
        });
      } else {
        return res.status(401).json({ message: "Incorrect password" });
      }
    }
    return res.status(404).json({ message: "User or Branch not found" });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};


// forgot password 
export const forgotPassword = async (req, res) => {
  const { phone, step, code, newPassword } = req.body;

  try {
    if (step === "send") {
      const sentCode = await sendVerificationCode(phone);
      return res.json({ message: "Code sent"});
    }

    if (step === "reset") {
      await verifyCode({ phone, code, purpose: "resetPassword", newPassword });
      return res.json({ message: "Password reset successful" });
    }

    return res.status(400).json({ message: "Invalid step" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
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



// CRUD - delete user
export const deleteUser = async(req, res) => {
  const { id } = req.params;
  try {
    const userDelete = await UserModel.findOneAndDelete({ id });
    if (!userDelete)
    {
      return res.status(404).json({message: "User Not Found" });
    }
    res.status(200).json({message: "User Delete Successfully"});
  } catch (error) {
    res.status(500).json({message: "Unable to delete User", error: error.message }); 
  }
}

// CRUD - get all user
export const getAllUser = async (req, res) => {
  const { page = 1, limit = 10, search = "", year, startDate, endDate } = req.query;

  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);

  let filter = {
    role: 'user',
  };

  let isFilterApplied = false;

  // Search by name or email
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
    isFilterApplied = true;
  }

  // Filter by year
  if (year) {
    const yearStart = new Date(`${year}-01-01 00:00:00`);
    const yearEnd = new Date(`${year}-12-31 23:59:59`);
    filter.createdAt = { $gte: yearStart, $lte: yearEnd };
    isFilterApplied = true;
  }

  // Filter by custom date range (overrides year if both are provided)
  if (startDate && endDate) {
    const start = new Date(`${startDate} 00:00:00`);
    const end = new Date(`${endDate} 23:59:59`);
    filter.createdAt = { $gte: start, $lte: end };
    isFilterApplied = true;
  }

  try {
    const users = await UserModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    const totalUsers = await UserModel.countDocuments(filter);

    const minMax = await UserModel.aggregate([
      { $match: { role: 'user' } },
      {
        $group: {
          _id: null,
          minDate: { $min: "$createdAt" },
          maxDate: { $max: "$createdAt" },
        },
      },
    ]);

    let minYear = null;
    let maxYear = null;
    if (minMax.length > 0) {
      minYear = new Date(minMax[0].minDate).getFullYear();
      maxYear = new Date(minMax[0].maxDate).getFullYear();
    }

    res.status(200).json({
      totalUsers,
      currentPage: pageNum,
      totalPages: Math.ceil(totalUsers / limitNum),
      data: users,
      isFilterApplied,
      minYear,
      maxYear,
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
      return res.status(404).json({message: "Unable get User By ID"  });
    }
<<<<<<< HEAD
    res.status(200).json({message: "User Fetched Successfully By ID", data: allUser});
=======
    res.status(200).json({message: "User Fetched Successfully By ID" , data: allUser});
>>>>>>> ecd38aa87e6c97abbd846eaed4aa17717dfba774
    
  } catch (error) {
    res.status(500).json({message: "Unable to Fetch User By ID", error: error.message });
    
  }
}
