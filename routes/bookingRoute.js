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
    authenticate
} from "../middleware/authenticate.js";
const router = express.Router();

router.post('/partial',authenticate, partialBooking);
router.post('/', authenticate, createBooking);
router.get('/', authenticate, getAllBooking);
router.get('/:id',authenticate, getBookingById);
router.delete('/:id',authenticate, deleteBooking);
router.put('/',authenticate, updateBooking);


export default router;