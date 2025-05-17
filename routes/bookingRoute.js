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
    updateBooking 
} from "../controllers/bookingController.js";
import { authenticate } from "../middleware/authenticate.js";
const router = express.Router();

router.post('/partial', authenticate, partialBooking);
router.post('/', authenticate, sendOrVerifyOtp)
router.post('/', authenticate, createBooking);
router.get('/', authenticate, getAllBooking);
router.get('/:id', authenticate, getBookingById);
router.get('/:id', authenticate, getBookingsByBranch);
router.delete('/:id',authenticate, deleteBooking);
router.put('/', authenticate, updateBooking);
router.post('/confirm/:id', authenticate, bookingConfirmation);


export default router;