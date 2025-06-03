import dotenv from "dotenv"
dotenv.config()
export const authenticate = (req, res, next) => {
  const token = req.header("Authorization")?.replace("Bearer ", "");

  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }

  if (token !== process.env.BEARER_TOKEN) {
    return res.status(401).json({ error: "Invalid token" });
  }
// Token is valid then proceed to route
  next(); 
};




 
