import UserModel from "../models/userRegister.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// register user
export const registerUser = async (req, res) => {
  try {
    const { name, phone, password, email} = req.body;

    let defaultPassword='er963jtygjkh35sdnhrgsd'
    if (password) {
      defaultPassword = password
    }

    const existingUser = await UserModel.findOne({ phone });
    console.log('existingUser',existingUser)
    if (existingUser) return res.status(400).json({ error: "Phone already registered" });

    const hashedPassword = await bcrypt.hash(defaultPassword, 10);

    const newUser = new UserModel({
      name,
      phone,
      email,
      password: hashedPassword,
    });

    await newUser.save();

    res.status(201).json({ message: "User registered", user: newUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// login user
export const loginUser = async (req, res) => {
  try {
    const { phone, password } = req.body;

    const user = await UserModel.findOne({ phone });
    if (!user) return res.status(404).json({ error: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ error: "Invalid credentials" });

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: "1d" });

    res.json({ message: "Login successful", token, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// update user
export const updateUser = async (req, res) => {
  try {
    const userId = req.user._id;
    const updatedData = req.body;

    if (updatedData.userPassword) {
      updatedData.userPassword = await bcrypt.hash(updatedData.userPassword, 10);
    }

    const updatedUser = await UserModel.findByIdAndUpdate(userId, updatedData, { new: true });

    res.json({ message: "User updated", user: updatedUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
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
    const userDelete = await UserModel.findOneAndDelete({id});
    if (!userDelete)
    {
      return res.status(404),json({message: "User Not Found "});
    }
    res.status(200).json({message: "User Delete Successfully"});
    
  } catch (error) {
    res.json({message: "Unable to delete User", error}); 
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
    });

  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({
      message: "Server Error",
    });
  }
};

// CRUD - get all user by id
export const getAllUserById = async (req, res) => {
  const { id } = req.params;
  try {
    const allUser = await UserModel.findOne({id});
    if(!allUser)
    {
      return res.status(404).json({message: "Unable get User By ID"});
    }
    res.status(200).json({message: "User Fetched Successfully By ID"});
    
  } catch (error) {
    res.status(500).json({message: "Unable to Fetch User By ID", error});
    
  }
}