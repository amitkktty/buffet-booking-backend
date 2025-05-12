import express from 'express';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import cors from 'cors';
// import http from "http";
// import { Server } from 'socket.io';


// Routes
import bookingRoute from './routes/bookingRoute.js'
import authRoutes from './routes/auth.route.js';
import branchRoutes from './routes/branch.route.js';

dotenv.config();
connectDB();

const app = express();
app.use(cors());
app.use(express.json());

// routes
app.use('/api/booking', bookingRoute);
app.use('/api/auth', authRoutes);
app.use('/api/branches', branchRoutes);


// const server = http.createServer(app);
// const io = new Server(server, {
//     cors: {
//         origin: '*',
//     methods: ['GET', 'POST', 'PUT', 'DELETE']
//     }
// });
// app.set('io', io);
// io.on('connection',(socket)=>{
//     console.log("New Client Connected: ", socket.id);
// })
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
