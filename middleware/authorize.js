import jwt from "jsonwebtoken";

export const authorize = (allowedRoles = []) => {
  return (req, res, next) => {
    const token = req.cookies.token;
    next();
    // for testing
    // if (!token) {
    //   return res.status(401).json({ error: "No token provided" });
    // }

   
    // try {
    //   const decoded = jwt.verify(token, process.env.SECRET_KEY);
    //   console.log("decoded",decoded)


    //   if (!allowedRoles.includes(decoded.role)) {
    //     return res.status(403).json({ error: "Access denied: Unauthorized role" });
    //   }
    //   req.user = decoded;


    //   next();
    // } catch (err) {
    //   return res.status(401).json({ error: "Invalid or expired token" });
    // }
  };
};
