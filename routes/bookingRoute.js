import express from "express";
import { 
    partialBooking,
    sendOrVerifyOtp,
    createBooking,
    getAllBooking,
    getBookingById,
    getBookingsByBranch,
    deleteBooking,
    bookingConfirmation,
    updateBooking,
    addOfflinePayment,
    getOfflinePaymentsByUser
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
router.put('/updates/:id', authenticate, updateBooking);
router.post('/confirm/:id', authenticate, bookingConfirmation);
router.post('/payment-history', authenticate, addOfflinePayment);
router.get('/payments/:userId', authenticate, getOfflinePaymentsByUser);


export default router;