import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import http from "http"; // for server creation
// Socket.IO
// DB and Routes
import connectDB from "./config/db.js";
import bookingRoute from "./routes/bookingRoute.js";
import branchRoutes from "./routes/branch.route.js";
import paymentRoutes from "./routes/payment.route.js";
import userRoute from "./routes/userRoutes.js";
import branchSecretRoutes from "./routes/branchSecret.route.js";
import slotRoutes from "./routes/slot.route.js";
import dashboardRoute from "./routes/dashboardRoutes.js";
import { initSocket } from "./middleware/sockets.js";
import otpRoutes from "./routes/otpVerificationRoutes.js";
//import "./scheduler/retryScheduler.js";
import priceRoutes from "./routes/priceRoute.js";
import testRoute from "./routes/testRoute.js"; 
import ticketRoutes from "./routes/ticket.route.js"


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
connectDB();

const app = express();
const server = http.createServer(app); // Create HTTP server

const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      "http://localhost:5173",
      "http://localhost:4173",
      "https://shantilal-dashboard.netlify.app",
      "https://shantilal-dashboard-xi.vercel.app",
    ];
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());

// Serve uploaded images statically
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// API Routes
app.use("/api/user", userRoute);
app.use("/api/booking", bookingRoute);
app.use("/api/branches", branchRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/branch-secrets", branchSecretRoutes);
app.use("/api/slots", slotRoutes);
app.use("/api", dashboardRoute);
app.use("/api/otp", otpRoutes);
app.use("/api", priceRoutes);
app.use("/api/test", testRoute );
app.use("api/ticket", ticketRoutes);

// Initialize Socket.IO
initSocket(server);  

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
