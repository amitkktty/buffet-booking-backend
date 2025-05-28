// import { v4 as uuidv4 } from "uuid";
// import PaymentHistory from "../models/paymentHistory.js";
// import Booking from "../models/userBooking.js";
// import UserModel from "../models/userRegister.js";

// export const dashboard = async(req, res) => {
//    const { startDate, endDate} = req.query
//     try {
//         let filter = {};
//         if (startDate && endDate) {
//             const start = new Date(`${startDate} 00:00:00`);
//             const end = new Date(`${endDate} 23:59:59`);
//             filter.createdAt = { $gte: start, $lte: end };
//     }
//     const totalBookings = await Booking.countDocuments(filter);

//       const totalGuests = Booking.reduce((acc, booking) => {
//       const adults = booking.adult || 0;
//       const children = booking.child || 0;
//       return acc + adults + children;
//     }, 0);
//     res.status(200).json({
//         message: "Data for dashboard fetched successfully",
//         totalBookings,
//         totalGuests,
//     })
    
        
//     } catch (error) {
//         res.status(500).json({message: "unable to get data for dashboard", error: error.message});
        
//     }
// }