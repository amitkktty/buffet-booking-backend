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
  createPayment,
  getAllPendingBooking,
  getBookingswithDueAmounts,
  getTransferredBookings,
} from "../controllers/bookingController.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
const router = express.Router();

router.post("/partial", authenticate, partialBooking);
router.post("/otp", authenticate, sendOrVerifyOtp);
router.post("/create", authenticate, createBooking);
router.get("/", authenticate, getAllBooking);
router.get(
  "/pending-booking/:branchUUID",
  authenticate,
  authorize(["admin", "branch"]),
  getAllPendingBooking
);
router.get(
  "/branch-booking/:id",
  authenticate,
  authorize(["admin", "branch"]),
  getBookingsByBranch
);
router.get(
  "/due-bookings",
  authenticate,
  authorize(["admin", "branch", "user"]),
  getBookingswithDueAmounts
);
router.get("/:id", authenticate, getBookingById);

router.delete(
  "/:id",
  authenticate,
  authorize(["admin", "branch"]),
  deleteBooking
);
router.put("/update/:id", authenticate, updateBooking);
router.post(
  "/confirm/:id",
  authenticate,
  authorize(["admin", "branch"]),
  bookingConfirmation
);

router.post("/payment/create/:bookingId", createPayment);
router.post("/payments/:bookingId", authenticate, addDuePaymentByBookingId);

router.get("/bookings/transferred", authenticate,authorize(["admin","branch"]), getTransferredBookings);
export default router;
