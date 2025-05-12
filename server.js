import express from 'express';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import cors from 'cors';
import bookingRoute from './routes/bookingRoute.js'

// Routes
import authRoutes from './routes/auth.route.js';
import branchRoutes from './routes/branch.route.js';
import paymentRoutes from "./routes/payment.route.js";

dotenv.config();
connectDB();

const app = express();
// app.use(cors());
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true, // If you're using cookies or authentication headers
}));
app.use(express.json());

// routes
app.use('/api/booking', bookingRoute);
app.use('/api/auth', authRoutes);
app.use('/api/branches', branchRoutes);
app.use("/api/payment", paymentRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
