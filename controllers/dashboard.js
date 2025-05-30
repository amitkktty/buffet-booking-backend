import Booking from "../models/userBooking.js";
import UserModel from "../models/userRegister.js";

export const dashboard = async(req, res) => {
   const { startDate, endDate} = req.query;
   const { id } = req.params;

    try {
        let filter = {
          isInfoCompleted: true,
        };
        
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

    // most popular slot data
    const mostPopularSlotData = await Booking.aggregate([
  { $match: filter },
  {
    $addFields: {
      totalGuests: { $add: ["$adult", "$child"] }
    }
  },
  {
    $lookup: {
      from: "slots",
      localField: "slotUUID",
      foreignField: "slotUUID",
      as: "slotInfo"
    }
  },
  { $unwind: "$slotInfo" },
  {
    $group: {
      _id: "$slotInfo.slotTime",
      guestCount: { $sum: "$totalGuests" }
    }
  },
  { $sort: { guestCount: -1 } },
  { $limit: 1 }
]);
const mostPopularSlot = mostPopularSlotData[0]?._id ?? null;


// most popular branch name
   const mostPopularbranchData = await Booking.aggregate([
  { $match: filter },
  {
    $addFields: {
      totalGuests: { $add: ["$adult", "$child"] }
    }
  },
  {
    $lookup: {
      from: "branches",
      localField: "branchUUID",
      foreignField: "branchUUID",
      as: "branchInfo"
    }
  },
  { $unwind: "$branchInfo" },
  {
    $group: {
      _id: "$branchInfo.name",
      guestCount: { $sum: "$totalGuests" }
    }
  },
  { $sort: { guestCount: -1 } },
  { $limit: 1 }
]);
const mostPopularbranch = mostPopularbranchData[0]?._id ?? null;

// popular buffet
 const buffetStats = await Booking.aggregate([
      { $match: filter },
      {
        $addFields: {
          totalGuests: { $add: ["$adult", "$child"] },
          dayOfWeek: { $dayOfWeek: "$bookingDate" } 
        }
      },
      {
        $addFields: {
          isWeekend: {
            $or: [
              // 1 = Sunday, ...... 7 = Saturday
              { $eq: ["$dayOfWeek", 1] }, 
              { $eq: ["$dayOfWeek", 7] }  
            ]
          }
        }
      },
      {
        $group: {
          // true = weekend, false = weekday
          _id: "$isWeekend", 
          totalGuests: { $sum: "$totalGuests" }
        }
      }
    ]);

    let weekdayGuests = 0;
    let weekendGuests = 0;

    buffetStats.forEach(item => {
      if (item._id === true) {
        weekendGuests = item.totalGuests;
      } else {
        weekdayGuests = item.totalGuests;
      }
    });

    const mostPopularBuffet = weekendGuests > weekdayGuests
      ? "Sat-Sun"
      : "Mon-Fri";


// const user = await UserModel.findone({ id });
// if(!user)
// {
//   res.status(404).json({message: "User not found"});
// }
// const totalBookingByUser = await Booking.findone(id: booking.userId);
// if(!totalBookingByUser)
// {
//   res.status(404).json({message: "booking not find"});

// }




    res.status(200).json({
        message: "Data for dashboard fetched successfully",
        data : {
        totalBookings,
        totalGuests,
        mostPopularbranch,
        mostPopularSlot,
        mostPopularBuffet
        } 
    })
    
        
    } catch (error) {
        res.status(500).json({message: "unable to get data for dashboard", error: error.message});
        
    }
} 