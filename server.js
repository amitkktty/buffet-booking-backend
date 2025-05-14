import express from 'express';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import cors from 'cors';

// Routes
<<<<<<< HEAD
import bookingRoute from './routes/bookingRoute.js'
// Routes
=======
>>>>>>> ec69ad846480aca49f733a68b9755b78e0959c4b
import authRoutes from './routes/auth.route.js';
import bookingRoute from './routes/bookingRoute.js'
import branchRoutes from './routes/branch.route.js';
import paymentRoutes from "./routes/payment.route.js";
import userRoute from './routes/userRoutes.js';

dotenv.config();
connectDB();

const app = express();
app.use(cors());
app.use(express.json());

// routes
app.use('/api/user', userRoute);
app.use('/api/booking', bookingRoute);
app.use('/api/auth', authRoutes);
app.use('/api/branches', branchRoutes);
app.use('/api/payment', paymentRoutes);


const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
