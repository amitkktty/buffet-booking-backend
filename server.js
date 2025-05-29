import express from 'express';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import cookieParser from "cookie-parser";
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

// Routes
import bookingRoute from './routes/bookingRoute.js'
import branchRoutes from './routes/branch.route.js';
import paymentRoutes from "./routes/payment.route.js";
import userRoute from './routes/userRoutes.js';
import branchSecretRoutes from './routes/branchSecret.route.js';
import slotRoutes from './routes/slot.route.js';
import dashboardRoute from './routes/dashboardRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
connectDB();

const app = express();
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:4173',
  'https://shantilal-dashboard.netlify.app',
];

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.warn(`Blocked CORS request from origin: ${origin}`);
      callback(null, false); // Prevent crash
    }
  },
  credentials: true,
};

app.use(cors(corsOptions));
// app.options('*', cors(corsOptions));


app.use(express.json());
app.use(cookieParser());


// Serve uploaded images statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
// routes
app.use('/api/user', userRoute);
app.use('/api/booking', bookingRoute);
app.use('/api/branches', branchRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/branch-secrets', branchSecretRoutes);
app.use("/api/slots", slotRoutes);
app.use("/api", dashboardRoute);


const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
