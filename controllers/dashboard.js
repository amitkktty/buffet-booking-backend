import { v4 as uuidv4 } from "uuid";
import PaymentHistory from "../models/paymentHistory.js";
import Booking from "../models/userBooking.js";


export const dashboard = async(req, res) => {
   const { startDate, endDate} = req.query
    try {
        let filter = {};
        if (startDate && endDate) {
            const start = new Date(`${startDate} 00:00:00`);
            const end = new Date(`${endDate} 23:59:59`);
            filter.createdAt = { $gte: start, $lte: end };
    }

    const bookings = await Booking.find(filter);
    const totalBookings = bookings.length;
  
      const totalGuests = bookings.reduce((acc, booking) => {
      const adults = booking.adult || 0;
      const children = booking.child || 0;
      return acc + adults + children;
    }, 0);

    const mostPopularSlotData = await Booking.aggregate([
      { $match: filter },
      {
        $group: {
          _id: "$slotUUID",
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 1 }
    ]);

    const mostPopularSlotUUID = mostPopularSlotData[0]?._id ?? null;
    const mostPopularSlotCount = mostPopularSlotData[0]?.count ?? 0;

    const mostPopularBranchData = await Booking.aggregate([
    { $match: filter },
  {
    $group: {
      _id: "$branchUUID", 
      count: { $sum: 1 }    
    }
  },
  { $sort: { count: -1 } }, 
  { $limit: 1 }            
]);

const mostPopularBranchUUID = mostPopularBranchData[0]?._id ?? null;
const mostPopularBranchCount = mostPopularBranchData[0]?.count ?? 0;

    res.status(200).json({
        message: "Data for dashboard fetched successfully",
        totalBookings,
        totalGuests,
        mostPopularSlotUUID,
        mostPopularSlotCount,
        mostPopularBranchUUID,
        mostPopularBranchCount
    })
    
        
    } catch (error) {
        res.status(500).json({message: "unable to get data for dashboard", error: error.message});
        
    }
} 