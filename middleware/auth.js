import jwt from "jsonwebtoken";
// import User from "../models/User.js";
import UserModel from "../models/userRegister.js";


// Middleware to check token and attach user
// export const authenticate = async (req, res, next) => {
//   const token = req.header("Authorization")?.replace("Bearer ", "");
//   if (!token) return res.status(401).json({ error: "No token provided" });

//   try {
//     const decoded = jwt.verify(token, process.env.JWT_SECRET);
//     const user = await User.findById(decoded.id);
//     if (!user) return res.status(401).json({ error: "Invalid token" });

//     req.user = user; // attach user to request
//     next();
//   } catch (err) {
//     res.status(401).json({ error: "Unauthorized" });
//   }
// };

// Middleware to authorize roles
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    next();
  };
};
