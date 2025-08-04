import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Booking from "../models/userBooking.js";
import Branch from "../models/Branch.js";
import User from "../models/userRegister.js";
import {
  sendResetPasswordCode,
  verifyResetCodeAndSetPassword,
} from "../services/verficationService.js";

const setCookies = (res, token) => {
  const isProduction = process.env.NODE_ENV === "production";

  res.cookie("reqToken", token, {
    httpOnly: false,
    secure: isProduction,
    sameSite: isProduction ? "None" : "Lax",
    maxAge: 2 * 60 * 24 * 60 * 1000,
  });
};

export const registerUser = async (req, res) => {
  try {
    const { name, phone, password } = req.body;
    const existingUser = await User.findOne({ phone });
    if (existingUser)
      return res.status(400).json({ message: "Phone already registered" });
    let plainPassword = password;
    if (!plainPassword) {
      plainPassword = `Pass-${Math.random().toString(36).slice(-4)}`;
    }
    const hashedPassword = await bcrypt.hash(plainPassword, 10);
    const newUser = new User({
      name,
      phone,
      password: hashedPassword,
    });
    await newUser.save();

    const payload = {
      id: newUser.id,
      role: newUser.role || "user",
    };
    const token = jwt.sign(payload, process.env.SECRET_KEY, {
      expiresIn: "2d",
    });
    setCookies(res, token);
    res.status(201).json({
      message: "User registered successfully",
      user: newUser,
      // generatedPassword: password ? undefined : plainPassword,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "User Not Registered", error: error.message });
  }
};

export const getLoginData = async (phone) => {
  const user = await User.findOne({ phone });
  if (user) {
    return {
      id: user.id,
      name: user.name,
      phone: user.phone,
      role: user.role || "user",
    };
  }

  const branch = await Branch.findOne({ contact: phone });
  if (branch) {
    return {
      id: branch.branchUUID,
      name: branch.name,
      phone: branch.contact,
      role: branch.role || "branch",
    };
  }

  return null;
};

export const loginUser = async (req, res) => {
  const { phone, password } = req.body;

  try {
    let user = await User.findOne({ phone });

    if (user) {
      const isMatch = await bcrypt.compare(password, user.password);
      if (isMatch) {
        const payload = {
          id: user.id,
          role: user.role || "user",
        };
        const token = jwt.sign(payload, process.env.SECRET_KEY, {
          expiresIn: "2d",
        });
        setCookies(res, token);

        return res.status(200).json({
          message: "User login successful",

          data: {
            id: user.id,
            name: user.name,
            phone: user.phone,
            role: user.role,
          },
        });
      } else {
        return res.status(401).json({ message: "Incorrect password" });
      }
    }
    let branch = await Branch.findOne({ contact: phone });

    if (branch) {
      const isMatch = await bcrypt.compare(password, branch.password);
      if (isMatch) {
        const payload = {
          id: branch.branchUUID,
          role: branch.role || "branch",
          isActive: branch.isActive,
        };
        const token = jwt.sign(payload, process.env.SECRET_KEY, {
          expiresIn: "2d",
        });
        setCookies(res, token);

        return res.status(200).json({
          message: "Branch login successful",
          data: {
            id: branch.branchUUID,
            name: branch.name,
            phone: branch.contact,
            role: branch.role,
          },
        });
      } else {
        return res.status(401).json({ message: "Invalid Crediential" });
      }
    }
    return res.status(404).json({ message: "User or Branch not found" });
  } catch (error) {
    console.error("Login error:", error);
    return res
      .status(500)
      .json({ message: "Server error", error: error.message });
  }
};

export const getprofile = async (req, res) => {
  const { id } = req.params;
  try {
    let user = await User.findOne({ id });
    if (user) {
      return res.status(200).json({
        message: "User Profile details",
        data: {
          id: user.id,
          photo: user.photo,
          name: user.name,
          phone: user.phone,
          email: user.email,
          address: user.address,
          state: user.state,
          city: user.district,
          pin: user.pin,
          role: user.role,
          isVerified: user.isVerified,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      });
    }

    let branch = await Branch.findOne({ branchUUID: id });
    if (branch) {
      return res.status(200).json({
        message: "Branch Profile details",
        data: {
          id: branch.branchUUID,
          name: branch.name,
          authorizedPerson: branch.authorizedPerson,
          address: branch.address,
          locality: branch.locality,
          city: branch.city,
          state: branch.state,
          pin: branch.pin,
          phone: branch.contact,
          email: branch.email,
          role: branch.role,
          photo: branch.displayPhoto,
          mapLink: branch.mapLink,
          isActive: branch.isActive,
          createdAt: branch.createdAt,
          updatedAt: branch.updatedAt,
        },
      });
    }

    return res.status(404).json({ message: "Profile not found" });
  } catch (error) {
    return res.status(500).json({ message: "Server error" });
  }
};

export const forgotPassword = async (req, res) => {
  const { phone, step, code, newPassword } = req.body;

  try {
    if (step === "send") {
      const sentCode = await sendResetPasswordCode(phone);
      return res.json({ message: "Code sent" });
    }

    if (step === "reset") {
      await verifyResetCodeAndSetPassword({ phone, code, newPassword });
      return res.json({ message: "Password reset successful" });
    }

    return res.status(400).json({ message: "Invalid step" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const updatedData = req.body;
    const photo = req.file ? `/uploads/${req.file.filename}` : "";
    const saveToData = {
      ...updatedData,
      photo: photo,
    };
    if (saveToData.password) {
      saveToData.password = await bcrypt.hash(saveToData.password, 10);
    }
    const updatedUser = await User.findOneAndUpdate({ id }, saveToData, {
      new: true,
    });
    res.json({ message: "User updated", user: updatedUser });
  } catch (error) {
    res.status(500).json({ message: "Updation Failed", error: error.message });
  }
};

export const deleteUser = async (req, res) => {
  const { id } = req.params;
  try {
    const userDelete = await User.findOneAndDelete({ id });
    if (!userDelete) {
      return res.status(404).json({ message: "User Not Found" });
    }
    res.status(200).json({ message: "User Delete Successfully" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Unable to delete User", error: error.message });
  }
};

export const getAllUser = async (req, res) => {
  const {
    page = 1,
    limit = 10,
    search = "",
    year,
    startDate,
    endDate,
  } = req.query;

  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);

  let filter = {
    role: "user",
  };

  let isFilterApplied = false;

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { phone: { $regex: search, $options: "i" } },
    ];
    isFilterApplied = true;
  }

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
    let query = User.find(filter).sort({ createdAt: -1 });

    if (limitNum > 0) {
      query = query.skip((pageNum - 1) * limitNum).limit(limitNum);
    }

    const users = await query.exec();

    const totalUsers = await User.countDocuments(filter);

    const minMax = await User.aggregate([
      { $match: { role: "user" } },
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
    const allUser = await User.findOne({ id });
    if (!allUser) {
      return res.status(404).json({ message: "Unable get User By userID" });
    }
    res
      .status(200)
      .json({ message: "User Fetched Successfully By ID", data: allUser });
  } catch (error) {
    res.status(500).json({
      message: "Unable to Fetch User By userID",
      error: error.message,
    });
  }
};

export const getUserByBranchId = async (req, res) => {
  try {
    const { branchUUID, startDate, endDate } = req.query;

    const user = req.user;
    const filter = { isInfoCompleted: true, bookingStatus: "confirmed" };

    if (user.role === "branch") {
      filter.branchUUID = user.id;
    } else {
      if (branchUUID) {
        filter.branchUUID = branchUUID;
      }
    }
    if (startDate && endDate) {
      const start = new Date(`${startDate}T00:00:00`);
      const end = new Date(`${endDate}T23:59:59`);
      filter.bookDate = { $gte: start, $lte: end };
    }

    const bookings = await Booking.find(filter);

    res.status(200).json({
      message: "Confirmed bookings fetched successfully",
      bookings,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "booking unable to fetched", error: error.message });
  }
};

export const changePassword = async (req, res) => {
  const { targetId, targetType, oldPassword, newPassword } = req.body;
  const requester = req.user; // { role: "user" | "branch" | "admin", id: "..." }

  const isAdmin = requester.role === "admin";

  // Normalize admin to user type since it's stored in User model
  const isUserTarget = targetType === "user" || targetType === "admin";
  const isBranchTarget = targetType === "branch";

  const Model = isUserTarget ? User : isBranchTarget ? Branch : null;

  if (!Model) {
    return res.status(400).json({ message: "Invalid targetType" });
  }

  let actualTargetId;

  if (isAdmin) {
    const isSelf = !targetId || requester.id === targetId;
    actualTargetId = isSelf ? requester.id : targetId;
  } else {
    // Users/branches can only change their own password
    const isMatchingRole =
      (isUserTarget && requester.role === "user") ||
      (isBranchTarget && requester.role === "branch");

    if (!isMatchingRole) {
      return res.status(403).json({
        message: "Unauthorized to change this type's password",
      });
    }

    actualTargetId = requester.id;
  }

  // Define the query field depending on the model
  const query = isUserTarget
    ? { id: actualTargetId }
    : { branchUUID: actualTargetId };

  console.log("Querying Model:", Model.modelName);
  console.log("Using query:", query);

  try {
    const target = await Model.findOne(query);
    if (!target) {
      return res.status(404).json({ message: "Target not found" });
    }

     const isSelfUpdate = requester.id === actualTargetId;
    
    // Self-updates require old password check
    if (isSelfUpdate) {
      if (!oldPassword) {
        return res.status(400).json({ message: "Old password is required" });
      }

      const isMatch = await bcrypt.compare(oldPassword, target.password);
      if (!isMatch) {
        return res.status(400).json({ message: "Old password is incorrect" });
      }
    }

    // Set new password
    if (isUserTarget) {
      // Manually hash new password (User schema does not auto-hash)
      const salt = await bcrypt.genSalt(10);
      target.password = await bcrypt.hash(newPassword, salt);
    } else {
      // Branch schema auto-hashes
      target.password = newPassword;
    }

    await target.save();

    return res.status(200).json({ message: "Password updated successfully" });
  } catch (error) {
    console.error("Password change error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};
