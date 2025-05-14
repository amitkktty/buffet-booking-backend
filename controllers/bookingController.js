import Booking from '../models/userBooking.js';
import {v4 as uuidv4} from "uuid";


// partial booking
export const partialBooking = async(req, res) => {
   const {fullName, phone, email} = req.body;
  try {
    const booking = new Booking({
      fullName,
      phone, 
      email, 
    });
    await booking.save();
    res.status(201).json({ message: "Partial Booking Created", booking });
  } catch (error) {
    res.status(500).json({ message: "Partial Booking not done", error });
  }
};


// create booking
export const createBooking = async (req, res) => {
  const {
    fullName,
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
    branchUUID,
  } = req.body;

  try {
    const booking = new Booking({
      id: `SB-${uuidv4()}`,
      fullName,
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
      branchUUID,
    });

    await booking.save();
    res.status(201).json({message: "Booking created successfully", booking });
  } catch (error) {
    res.status(500).json({message: error.message });
  }
};

// get all booking
export const getAllBooking = async (req, res) => {
  const { page = 1, limit = 10, startDate, endDate, year, search } = req.query;
  const pageNum = parseInt(page);
const limitNum = parseInt(limit);
  const filter = {};
  if (startDate && endDate) {
    filter.bookingDate = { $gte: new Date(startDate), $lte: new Date(endDate) };
  }
  if (year) {
    filter.bookingDate = { $gte: new Date(`${year}-01-01`), $lte: new Date(`${year}-12-31`) };
  }
  if (search) {
    filter.$or = [
      { fullName: { $regex: search, $options: "i" } },
      { phone: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      
    ];
  }
  try {
    const bookings = await Booking.find(filter)
      .sort({ bookingDate: -1 }) 
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .exec();
    const totalBookings = await Booking.countDocuments(filter); 
    res.status(200).json({
      data: bookings,
      totalBookings,
      currentPage: pageNum,
      totalPages: Math.ceil(totalBookings / limitNum),
    });
  } catch (error) {
    res.status(500).json({message:"Unable to get full booking", error});
    }
  };  

// get booking by ID
export const getBookingById = async (req, res) => {
  const { id } = req.params;
  try {
    const booking = await Booking.findOne({ id }) ;
    if (!booking) {
      return res.status(404).json({message: "Booking not found" });
    }
    res.status(200).json({message:"booking fetched successfully by ID", data: booking });
  } catch (error) {
    res.status(500).json({messag:"Unable to get booking by ID", error});
  }
};

// delete booking by ID
export const deleteBooking = async (req, res) => {
  const { id } = req.params;
  try {
    const booking = await Booking.findOneAndDelete({id});
    if (!booking) {
      return res.status(404).json({message: "Booking not found" });
    }
    res.status(200).json({message: "Booking deleted successfully" });
  } catch (error) {
    res.status(500).json({message:"Unable to delete booking", error });
  }
};

// update booking if partially done
export const updateBooking = async (req, res) => {
  const { id } = req.params;
  const updateData = req.body;

  try {
    const booking = await Booking.findOneAndUpdate({id}, updateData, { new: true });
    if (!booking) {
      return res.status(404).json({message: "Booking not found" });
    }
    res.status(200).json({message: "Booking updated successfully", booking});
  } catch (error) {
    res.status(500).json({message:"Unable to update booking", error});
  }
};


export const getBookingsByBranch = async (req, res) => {
  try {
    const { branchUUID } = req.params;

    const booking = await Booking.find({ branchUUID });

    res.status(200).json({message: "Booking fetched successfully by ID", booking });
  } catch (error) {
    res.status(500).json({message: "Error fetching bookings", error});
  }
};

export const bookingConfirmation = async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await Booking.findOne({id});
    if(!booking) {
     return res.status(404).json({message:"Booking not found", error});
    }
    booking.isBookingConfirmed = true;
    await booking.save();
    res.status(200).json({message: "Booking Confirmed"});

  } catch (error) {
    res.status(500).json({message: "Booking Confirmation Failed", error})
    
  }
}
