import express from 'express';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import cors from 'cors';

// Routes
import authRoutes from './routes/auth.route.js';
import bookingRoute from './routes/bookingRoute.js'
import branchRoutes from './routes/branch.route.js';
import paymentRoutes from "./routes/payment.route.js";
import userRoute from './routes/userRoutes.js';
import branchSecretRoutes from './routes/branchSecret.route.js';

dotenv.config();
connectDB();

const app = express();
app.use(cors());
app.use(express.json());

// routes
app.use('/api/user', userRoute);
app.use('/api/booking', bookingRoute);
// app.use('/api/auth', authRoutes);
app.use('/api/branches', branchRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/branch-secrets', branchSecretRoutes);


const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
