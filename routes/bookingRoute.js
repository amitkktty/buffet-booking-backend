import express from "express";
import { 
    partialBooking,
    createBooking,
    getAllBooking,
    getBookingById,
    deleteBooking,
    updateBooking 
} from "../controllers/bookingController.js";
import { 
    authenticate, 
    authorize 
} from "../middleware/auth.js";
const router = express.Router();

router.post('/partial',authenticate, partialBooking);
router.post('/', authenticate, createBooking);
router.get('/', authenticate,authorize('admin'), getAllBooking);
router.get('/:id',authenticate, authorize('admin'), getBookingById);
router.delete('/:id',authenticate,authorize('admin'), deleteBooking);
router.put('/',authenticate, authorize('admin'), updateBooking);


export default router;