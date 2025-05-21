import express from "express";
import {
    addDuePaymentByBookingId,
    bookingConfirmation,
    createBooking,
    deleteBooking,
    getAllBooking,
    getBookingById,
    getBookingsByBranch,
    partialBooking,
    sendOrVerifyOtp,
    updateBooking,
    createPayment
} from "../controllers/bookingController.js";
import { authenticate } from "../middleware/authenticate.js";
const router = express.Router();

router.post('/partial', authenticate, partialBooking);
router.post('/otp', authenticate, sendOrVerifyOtp)
router.post('/create', authenticate, createBooking);
router.get('/', authenticate, getAllBooking);
router.get('/:id', authenticate, getBookingById);
router.get('/:id', authenticate, getBookingsByBranch);
router.delete('/:id',authenticate, deleteBooking);
router.put('/update/:id', authenticate, updateBooking);
router.post('/confirm/:id', authenticate, bookingConfirmation);
router.post('/payment/create/:bookingId', createPayment);
router.post('/payments/:bookingId', authenticate, addDuePaymentByBookingId);


export default router;
