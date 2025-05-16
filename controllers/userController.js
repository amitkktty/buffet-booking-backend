import UserModel from "../models/userRegister.js";
import bcrypt from "bcryptjs";
// import jwt from "jsonwebtoken";

// user registration
export const registerUser = async (req, res) => {
  try {
<<<<<<< HEAD
    const { name, phone, password, email} = req.body;

    let defaultPassword='er963jtygjkh35sdnhrgsd'
    if (password) {
      defaultPassword = password
    }

    const existingUser = await UserModel.findOne({ phone });
    console.log('existingUser',existingUser)
    if (existingUser) return res.status(400).json({ error: "Phone already registered" });

    const hashedPassword = await bcrypt.hash(defaultPassword, 10);
=======
    const { name, phone, password} = req.body;

    const existingUser = await UserModel.findOne({ phone });
    if (existingUser) return res.status(400).json({ message: "Phone already registered"});
>>>>>>> 012411798fd58bf0aa7a34bc3e16550111270667

    // If user didn't provide password, generate a random one
    let plainPassword = password;
    if (!plainPassword) {
      plainPassword = `Pass-${Math.random().toString(36).slice(-4)}`;
    }
    const hashedPassword = await bcrypt.hash(plainPassword, 10);
    const newUser = new UserModel({
      name,
      phone,
<<<<<<< HEAD
      email,
=======
>>>>>>> 012411798fd58bf0aa7a34bc3e16550111270667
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
<<<<<<< HEAD
    if (!user) return res.status(404).json({ error: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ error: "Invalid credentials" });

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: "1d" });
=======
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!user.password) {
      return res.status(400).json({ message: "Password is missing or corrupted" });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    res.json({ message: "Login successful", data: user });
  } catch (error) {
    res.status(500).json({ message: "Login Unsuccessful", error: error.message });
  }
};
>>>>>>> 012411798fd58bf0aa7a34bc3e16550111270667


export const forgotPassword = async (req, res) => {
  try {
    const { phone, step, resetCode, newPassword } = req.body;

    const user = await UserModel.findOne({ phone });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    
    if (step === "reset") {
      if (!resetCode || !newPassword) {
        return res.status(400).json({ message: "Reset code and new password required" });
      }

      if (user.resetCode !== resetCode.toString()) {
        return res.status(400).json({ message: "Invalid reset code"});
      }

      if (Date.now() > user.resetCodeExpire) {
        return res.status(400).json({ message: "Reset code expired" });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      user.password = hashedPassword;
      user.resetCode = undefined;
      user.resetCodeExpire = undefined;
      await user.save();
      return res.json({ message: "Password reset successful" });
    }

   
    if (step === "send") {
      const code = "1234"
      user.resetCode = code;
      user.resetCodeExpire = Date.now() + 10 * 60 * 1000;
      await user.save();

      return res.json({ message: "Reset code sent to your phone", data: code });
    }
    return res.status(400).json({ message: "Invalid step"});
  } catch (error) {
    return res.status(500).json({ message: "Forgot password failed", error: error.message });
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
<<<<<<< HEAD
    const userDelete = await UserModel.findOneAndDelete({id});
=======
    const userDelete = await UserModel.findOneAndDelete({ id });
>>>>>>> 012411798fd58bf0aa7a34bc3e16550111270667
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
<<<<<<< HEAD
    }

   
    const totalUsers = await UserModel.countDocuments(filter);

    
=======
    }   
    const totalUsers = await UserModel.countDocuments(filter);
>>>>>>> 012411798fd58bf0aa7a34bc3e16550111270667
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
      error: error.message,
    });
  }
};

// CRUD - get all user by id
export const getAllUserById = async (req, res) => {
  const { id } = req.params;
  try {
<<<<<<< HEAD
    const allUser = await UserModel.findOne({id});
=======
    const allUser = await UserModel.findOne({ id });
>>>>>>> 012411798fd58bf0aa7a34bc3e16550111270667
    if(!allUser)
    {
      return res.status(404).json({message: "Unable get User By ID" });
    }
    res.status(200).json({message: "User Fetched Successfully By ID"});
    
  } catch (error) {
    res.status(500).json({message: "Unable to Fetch User By ID", error: error.message });
    
  }
}






  // "password": "raj@gmail.com"