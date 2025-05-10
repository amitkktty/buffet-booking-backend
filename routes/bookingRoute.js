import express from "express";
import { 
    partialBooking,
    createBooking,
    getAllBooking,
    getBookingById,
    deleteBooking,
    updateBooking 
} from "../controllers/bookingController.js";
const router = express.Router();

router.post('/partial',partialBooking);
router.post('/', createBooking);
router.get('/', getAllBooking);
router.get('/:id', getBookingById);
router.delete('/:id', deleteBooking);
router.put('/', updateBooking);


export default router;