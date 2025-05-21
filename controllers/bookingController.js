import { v4 as uuidv4 } from "uuid";
import PaymentHistory from "../models/paymentHistory.js";
import Booking from "../models/userBooking.js";
import UserModel from "../models/userRegister.js";
import {
  sendVerificationCode,
  verifyCode,
} from "../services/verficationService.js";

// partial booking
export const partialBooking = async (req, res) => {
  const { name, phone, email } = req.body;

  try {
    let user = await UserModel.findOne({ phone });

    if (user) {
      // Already registered — skip OTP
      const booking = new Booking({
        name,
        phone,
        email,
        userId: user.id,
      });

      await booking.save();

      return res.status(200).json({
        message: "User already exists. Partial booking created.",
        user,
        booking,
      });
    }

    // New user — save unverified user
    user = new UserModel({
      name,
      phone,
      email,
      isVerified: false,
    });
    await user.save();

    const booking = new Booking({
      name,
      phone,
      email,
      userId: user.id,
    });

    await booking.save();

    return res.status(201).json({
      message: "New user created. Partial booking created.",
      user,
      booking,
    });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

export const sendOrVerifyOtp = async (req, res) => {
  const { phone, code } = req.body;

  try {
    const user = await UserModel.findOne({ phone });
    if (!user) throw new Error("User not found");

    if (!code) {
      const sentCode = await sendVerificationCode(phone);
      return res.status(200).json({
        message: "OTP sent successfully",
        code: sentCode,
      });
    }

    await verifyCode({ phone, code, purpose: "verifyOtp" });

    user.isVerified = true;
    await user.save();

    return res.status(200).json({
      message: "OTP verified. User is now verified.",
      user,
    });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

// create booking
export const createBooking = async (req, res) => {
  const {
    name,
    phone,
    email,
    bookingPurpose,
    bookingDate,
    timeSlot,
    adult,
    child,
    otp,
    isOnline,
    payment,
    userId,
    branchUUID,
  } = req.body;

  try {
    const booking = new Booking({
      id: `SB-${uuidv4()}`,
      name,
      phone,
      email,
      bookingPurpose,
      bookingDate,
      timeSlot,
      adult,
      child,
      userId,
      otp,
      isOnline,
      payment,
      branchUUID,
    });

    await booking.save();
    res
      .status(201)
      .json({ message: "Booking created successfully", data: booking });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Booking not created", error: error.message });
  }
};

// get all booking
export const getAllBooking = async (req, res) => {
  const {
    page = 1,
    limit = 10,
    startDate,
    endDate,
    year,
    search,
    source,
    userId,
    bookingStatus,
    branchUUID,
    bookingMode,
    isLead,
  } = req.query;

  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const filter = {};
  let isFilterApplied = false;

  if (isLead) {
    filter.isInfoCompleted = false;
  } else {
    filter.isInfoCompleted = true;
  }
  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    filter.bookingDate = { $gte: start, $lte: end };
    if (isLead) {
      filter.bookingDate = { $gte: start, $lte: end };
    } else {
      filter.bookDate = { $gte: start, $lte: end };
    }
    isFilterApplied = true;
  }
  if (year) {
    const yearStart = new Date(`${year}-01-01`);
    const yearEnd = new Date(`${year}-12-31`);
    if (isLead) {
      filter.bookDate = { $gte: yearStart, $lte: yearEnd };
    } else {
      filter.bookingDate = { $gte: yearStart, $lte: yearEnd };
    }
    isFilterApplied = true;
  }
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { phone: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
    isFilterApplied = true;
  }
  if (source && !isLead) {
    if (source === "online") {
      filter.isOnline = true;
      isFilterApplied = true;
    }
    if (source === "offline") {
      filter.isOnline = false;
      isFilterApplied = true;
    }
  }
  if (bookingStatus && !isLead) {
    filter.bookingStatus = bookingStatus;
    isFilterApplied = true;
  }
  if (bookingMode && !isLead) {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    if (bookingMode === "today") {
      filter.bookingDate = { $gte: todayStart, $lte: todayEnd };
    } else if (bookingMode === "upcoming") {
      const tomorrow = new Date(todayStart);
      tomorrow.setDate(tomorrow.getDate() + 1);
      filter.bookingDate = { $gte: tomorrow };
    }
  }

  if (userId && !isLead) {
    filter.userId = userId;
  }
  if (branchUUID) {
    filter.branchId = branchUUID;
  }
  try {
    const sortKey = isLead ? "bookDate" : "bookingDate";
    const bookings = await Booking.find(filter)
      .sort({ [sortKey]: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .exec();
    console.log("Booking fetched", bookings);
    const bookingPaymentData = await Promise.all(
      bookings.map(async (booking) => {
        const paymentHistories = await PaymentHistory.find({
          bookingId: booking.id,
        });
        return {
          ...booking.toObject(),
          paymentHistories,
        };
      })
    );
    console.log("payment history", bookingPaymentData);
    const totalBookings = await Booking.countDocuments(filter);
    const minMax = await Booking.aggregate([
      {
        $group: {
          _id: null,
          minDate: { $min: "$bookingDate" },
          maxDate: { $max: "$bookingDate" },
        },
      },
    ]);
    let minYear = null;
    let maxYear = null;
    if (minMax.length > 0) {
      minYear = new Date(minMax[0].minDate).getFullYear();
      maxYear = new Date(minMax[0].maxDate).getFullYear();
    }
    res.status(200).json({
      message: "All Bookings fetched successfully",
      data: bookingPaymentData,
      totalBookings,
      currentPage: pageNum,
      totalPages: Math.ceil(totalBookings / limitNum),

      isFilterApplied,
      minYear,
      maxYear,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch bookings",
      error: error.message,
    });
  }
};

// get booking by ID
export const getBookingById = async (req, res) => {
  const { id } = req.params;
  try {
    const booking = await Booking.findOne({ id });
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }
    res
      .status(200)
      .json({ message: "booking fetched successfully by ID", data: booking });
  } catch (error) {
    res
      .status(500)
      .json({ messag: "Unable to get booking by ID", error: error.message });
  }
};

// delete booking by ID
export const deleteBooking = async (req, res) => {
  const { id } = req.params;
  try {
    const booking = await Booking.findOneAndDelete({ id });
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }
    res.status(200).json({ message: "Booking deleted successfully by ID" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Unable to delete booking", error: error.message });
  }
};

// update booking for the user who have incomplete information
export const updateBooking = async (req, res) => {
  const { id } = req.params;
  const updateData = req.body;

  try {
    const booking = await Booking.findOneAndUpdate({ id }, updateData, {
      new: true,
    });
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }
    res
      .status(200)
      .json({ message: "Booking updated successfully", data: booking });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Unable to update booking", error: error.message });
  }
};

// get branchwise booking
export const getBookingsByBranch = async (req, res) => {
  try {
    const { branchUUID } = req.params;

    const booking = await Booking.find({ branchUUID });

    res
      .status(200)
      .json({ message: "Booking fetched successfully by ID", data: booking });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching bookings", error: error.message });
  }
};

// for booking confirmation
export const bookingConfirmation = async (req, res) => {
  try {
    const { id } = req.params;
    const { bookingStatus = "", transferBrachId = "" } = req.body || {};
    const booking = await Booking.findOne({ id });
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }
    if (bookingStatus) {
      // transferbranchId - who is tranfering the branch
      if (transferBrachId) {
        booking.transferBrachId = booking.branchUUID;
        booking.branchUUID = transferBrachId;
      }
      booking.bookingStatus = bookingStatus;
    } else {
      booking.bookingStatus = "confirmed";
    }
    await booking.save();
    res.status(200).json({
      message: `${
        transferBrachId ? "Tranfered to " + transferBrachId : "Booking"
      } ${bookingStatus ? bookingStatus : "Confirmed"}`,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Booking Confirmation Failed", error: error.message });
  }
};

// for offline payement (We have multiple payment)
export const addOfflinePayment = async (req, res) => {
  try {
    const { bookingId, userId, branchUUID, paidAmount, txnId } = req.body;

    if (!bookingId || !userId || !branchUUID || !paidAmount) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // Step 1: Find booking
    const booking = await Booking.findOne({ id: bookingId });

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    // Step 2: Create payment history record
    const payment = await PaymentHistory.create({
      bookingId,
      userId,
      branchUUID,
      paidAmount,
      txnId,
    });

    // Step 3: Update booking payment details
    const newPaid =
      (Number(booking.payment.paidAmount) || 0) + Number(paidAmount);
    const newDue = Math.max((booking.payment.amount || 0) - newPaid, 0);

    booking.payment.paidAmount = newPaid;
    booking.payment.dueAmount = newDue;

    // If fully paid, update status
    if (newDue === 0) {
      booking.payment.status = "success";
    }

    await booking.save();

    res.status(201).json({
      message: "Offline payment recorded successfully",
      payment,
      updatedBookingPayment: booking.payment,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Multiple Payment History
export const getOfflinePaymentsByUser = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    const payments = await PaymentHistory.find({ userId });

    if (!payments || payments.length === 0) {
      return res
        .status(404)
        .json({ message: "No payments found for this user" });
    }

    res.status(200).json({
      message: "Offline payments fetched successfully",
      payments,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
