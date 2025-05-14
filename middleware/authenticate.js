import jwt from "jsonwebtoken";

// Middleware to check static bearer token from .env
export const authenticate = (req, res, next) => {
  const token = req.header("Authorization")?.replace("Bearer ", "");

  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }

  if (token !== process.env.BEARER_TOKEN) {
    return res.status(401).json({ error: "Invalid token" });
  }

  next(); // Token is valid, proceed to route
};





