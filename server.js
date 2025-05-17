import express from 'express';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import cors from 'cors';

// Routes
import bookingRoute from './routes/bookingRoute.js'
import branchRoutes from './routes/branch.route.js';
import paymentRoutes from "./routes/payment.route.js";
import userRoute from './routes/userRoutes.js';
import branchSecretRoutes from './routes/branchSecret.route.js';
import slotRoutes from './routes/slot.route.js';

dotenv.config();
connectDB();

const app = express();
app.use(cors());
app.use(express.json());

// routes
app.use('/api/user', userRoute);
app.use('/api/booking', bookingRoute);
app.use('/api/branches', branchRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/branch-secrets', branchSecretRoutes);
app.use("/api/slots", slotRoutes);


const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
