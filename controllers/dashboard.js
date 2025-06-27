import Booking from "../models/userBooking.js";
import Branch from "../models/Branch.js";
import PaymentHistory from "../models/paymentHistory.js";
import Slot from "../models/Slot.js";

// piechart data
export const piechart = async (req, res) => {
  try {
    const { branchUUID, startDate, endDate } = req.query;
    const user = req.user;
    const filter = { isInfoCompleted: true };

    if (user.role === "branch") {
      filter.branchUUID = user.id;
    } else {
      if (branchUUID) {
        filter.branchUUID = branchUUID;
      }
    }
    if (startDate && endDate) {
      const start = new Date(`${startDate} 00:00:00`);
      const end = new Date(`${endDate} 23:59:59`);
      filter = { $gte: start, $lte: end };
    }

    const bookings = await Booking.find(filter);
    if (!bookings.length) {
      return res.status(404).json({ message: "No bookings found" });
    }
    const statusCount = {
      confirmed: 0,
      pending: 0,
      rejected: 0,
      transferRequested: 0,
    };

    bookings.forEach((booking) => {
      const status = booking.bookingStatus?.toLowerCase();
      if (status === "confirmed") statusCount.confirmed++;
      else if (status === "pending") statusCount.pending++;
      else if (status === "rejected") statusCount.rejected++;
      else if (status === "transfer requested") statusCount.transferRequested++;
    });
    const total = bookings.length;
    const statusPercentage = {
      confirmed: ((statusCount.confirmed / total) * 100).toFixed(2),
      pending: ((statusCount.pending / total) * 100).toFixed(2),
      rejected: ((statusCount.rejected / total) * 100).toFixed(2),
      transferRequested: (
        (statusCount.transferRequested / total) *
        100
      ).toFixed(2),
    };

    res.status(200).json({
      totalBookings: total,
      statusPercentage,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching piechart data",
      error: error.message,
    });
  }
};

export const dashboard = async (req, res) => {
  try {
    const user = req.user;
    const { startDate, endDate } = req.query;

    let dateFilter = {};
    if (startDate && endDate) {
      const start = new Date(`${startDate} 00:00:00`);
      const end = new Date(`${endDate} 23:59:59`);
      dateFilter = { $gte: start, $lte: end };
    }

    if (user.role === "admin" || user.role === "branch") {
      let filter = { isInfoCompleted: true };
      if (Object.keys(dateFilter).length) {
        filter.createdAt = dateFilter;
      }
      if (user.role === "branch") {
        filter.branchUUID = user.id;
      }

      const bookings = await Booking.find(filter);
      const totalBookings = bookings.length;
      const totalGuests = bookings.reduce(
        (acc, b) => acc + (b.adult || 0) + (b.child || 0),
        0
      );

      const mostPopularSlotData = await Booking.aggregate([
        { $match: filter },
        { $addFields: { totalGuests: { $add: ["$adult", "$child"] } } },
        { $group: { _id: "$timeSlot", guestCount: { $sum: "$totalGuests" } } },
        { $sort: { guestCount: -1 } },
        { $limit: 1 },
      ]);
      const mostPopularSlot = mostPopularSlotData[0]?._id ?? null;

      const buffetStats = await Booking.aggregate([
        { $match: filter },
        {
          $addFields: {
            totalGuests: { $add: ["$adult", "$child"] },
            dayOfWeek: { $dayOfWeek: "$bookingDate" },
          },
        },
        {
          $addFields: {
            isWeekend: {
              $or: [{ $eq: ["$dayOfWeek", 1] }, { $eq: ["$dayOfWeek", 7] }],
            },
          },
        },
        {
          $group: {
            _id: "$isWeekend",
            totalGuests: { $sum: "$totalGuests" },
          },
        },
      ]);
      let weekdayGuests = 0;
      let weekendGuests = 0;
      buffetStats.forEach((item) => {
        if (item._id === true) weekendGuests = item.totalGuests;
        else weekdayGuests = item.totalGuests;
      });
      const mostPopularBuffet =
        weekendGuests > weekdayGuests ? "weekend" : "weekdays";

      let mostPopularBranch = null;
      if (user.role === "admin") {
        const branchStats = await Booking.aggregate([
          { $match: filter },
          { $addFields: { totalGuests: { $add: ["$adult", "$child"] } } },
          {
            $lookup: {
              from: "branches",
              localField: "branchUUID",
              foreignField: "branchUUID",
              as: "branchInfo",
            },
          },
          { $unwind: "$branchInfo" },
          {
            $group: {
              _id: "$branchInfo.name",
              guestCount: { $sum: "$totalGuests" },
            },
          },
          { $sort: { guestCount: -1 } },
          { $limit: 1 },
        ]);
        mostPopularBranch = branchStats[0]?._id ?? null;
      }

      const revenueFilter = { status: "success" };
      if (Object.keys(dateFilter).length) {
        revenueFilter.paymentDate = dateFilter;
      }
      if (user.role === "branch") {
        revenueFilter.branchUUID = user.id;
      }
      const revenueResult = await PaymentHistory.aggregate([
        { $match: revenueFilter },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$paidAmount" },
          },
        },
      ]);
      const totalRevenue = revenueResult[0]?.totalRevenue || 0;

      const response = {
        totalBookings,
        totalGuests,
        mostPopularSlot,
        mostPopularBuffet,
        totalRevenue,
      };
      if (user.role === "admin") {
        response.mostPopularBranch = mostPopularBranch;
      }

      return res.status(200).json({
        message: "Dashboard data fetched successfully",
        data: response,
      });
    }

    if (user.role === "user") {
      const bookings = await Booking.find({
        userId: user.id,
        isInfoCompleted: true,
      });

      const totalBookings = bookings.length;

      const now = new Date();
      const upcomingBookings = bookings.filter(
        (booking) => booking.bookingDate && booking.bookingDate > now
      ).length;

      // Find the most recent confirmed booking that is not in the future
      const today = new Date();
      today.setHours(23, 59, 59, 999);

      const recentPastBooking = await Booking.findOne({
        userId: user.id,
        isInfoCompleted: true,
        bookingStatus: "confirmed",
        bookingDate: { $lte: today },
      }).sort({ bookingDate: -1 });

      let recentBranchName = null;
      if (recentPastBooking?.branchUUID) {
        const branch = await Branch.findOne({
          branchUUID: recentPastBooking.branchUUID,
        });
        recentBranchName = branch?.name ?? null;
      }

      const bookingDueDetails = await Promise.all(
        bookings.map(async (booking) => {
          let latestPayment = null;
          if (booking.payments?.length) {
            latestPayment = await PaymentHistory.findOne({
              id: { $in: booking.payments },
            }).sort({ paymentDate: -1 });
          }

          const dueAmount = latestPayment ? latestPayment.dueAmount ?? 0 : 0;
          const status = latestPayment?.status ?? "pending";

          if (dueAmount > 0) {
            return {
              bookingId: booking.id,
              dueAmount,
              status,
            };
          }
          return null;
        })
      );
      const filteredDueDetails = bookingDueDetails.filter(Boolean);

      return res.status(200).json({
        message: "User dashboard data fetched successfully",
        data: {
          userId: user.id,
          totalBookings,
          upcomingBookings,
          recentBranchName,
          bookingDueDetails: filteredDueDetails,
        },
      });
    }

    res.status(403).json({ message: "Unauthorized role" });
  } catch (error) {
    res.status(500).json({
      message: "Unable to get dashboard data",
      error: error.message,
    });
  }
};
export const topBranches = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const filter = {};

    if (startDate && endDate) {
      const start = new Date(`${startDate} 00:00:00`);
      const end = new Date(`${endDate} 23:59:59`);
      filter.bookDate = { $gte: start, $lte: end };
    }

    const topBranchName = await Booking.aggregate([
      { $match: filter },
      {
        $group: {
          _id: "$branchUUID",
          total_bookings: { $sum: 1 },
        },
      },
      {
        $sort: { total_bookings: -1 },
      },
      {
        $lookup: {
          from: "branches",
          localField: "_id",
          foreignField: "branchUUID",
          as: "branchDetails",
        },
      },
      {
        $unwind: "$branchDetails",
      },
      {
        $project: {
          _id: 0,
          branch_name: "$branchDetails.name",
          total_bookings: 1,
        },
      },
    ]);

    res.status(200).json({
      data: topBranchName,
    });
  } catch (err) {
    res.status(500).json({ error: "MongoDB aggregation error", err });
  }
};

export const topSlots = async (req, res) => {
  try {
    const { startDate, endDate, branchUUID } = req.query;
    const user = req.user;

    const filter = {};

    if (user.role === "branch") {
      filter.branchUUID = user.id;
    } else if (branchUUID) {
      filter.branchUUID = branchUUID;
    }

    if (startDate && endDate) {
      const start = new Date(`${startDate}T00:00:00.000Z`);
      const end = new Date(`${endDate}T23:59:59.999Z`);
      filter.slotDate = { $gte: start, $lte: end };
    }

    const topTimeSlots = await Slot.aggregate([
      { $match: filter },
      {
        $addFields: {
          totalBookings: {
            $add: ["$totalOnlineBookings", "$totalOfflineBookings"],
          },
          bookingPercentage: {
            $cond: [
              { $eq: ["$totalTables", 0] },
              0,
              {
                $multiply: [
                  {
                    $divide: [
                      {
                        $add: ["$totalOnlineBookings", "$totalOfflineBookings"],
                      },
                      "$totalTables",
                    ],
                  },
                  100,
                ],
              },
            ],
          },
        },
      },
      { $sort: { bookingPercentage: -1 } },
      { $limit: 5 },
      {
        $project: {
          _id: 0,
          slotUUID: 1,
          slotDate: 1,
          slotTime: 1,
          branchUUID: 1,
          totalTables: 1,
          totalOnlineBookings: 1,
          totalOfflineBookings: 1,
          totalBookings: 1,
          bookingPercentage: { $round: ["$bookingPercentage", 2] },
        },
      },
    ]);

    console.log("topTimeSlots1111111",topTimeSlots)

    res.status(200).json({
      success: true,
      topSlots: topTimeSlots,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch top slots",
      error: error.message,
    });
  }
};

//Bhanwi
//URL: GET /api/dashboard/branch-revenue
//Query Params: branchUUID, month, year
//This doesnt filter bookingStatus only confired, the other api does
export const getBranchMonthlyRevenue = async (req, res) => {
  const { branchUUID, month, year } = req.query;

  if (!branchUUID || !month || !year) {
    return res.status(400).json({ message: "Missing required query params." });
  }

  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 1);

  const result = await PaymentHistory.aggregate([
    {
      $match: {
        branchUUID,
        status: "success",
        paymentDate: { $gte: startDate, $lt: endDate },
      },
    },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: "$paidAmount" },
      },
    },
  ]);

  const revenue = result[0]?.totalRevenue || 0;
  res.json({
    status: "success",
    message: "Revenue for the month fetched successfully",
    data: revenue,
  });
};

//  Bookings Summary API
// URL: GET /api/dashboard/booking-summary
// Query Params: branchUUID, month, year
export const getBookingSummary = async (req, res) => {
  const { branchUUID, month, year } = req.query;
  if (!branchUUID || !month || !year)
    return res.status(400).json({ message: "Missing params" });

  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 1);

  const statusCounts = await Booking.aggregate([
    {
      $match: {
        branchUUID,
        createdAt: { $gte: startDate, $lt: endDate },
      },
    },
    {
      $group: {
        _id: "$bookingStatus",
        count: { $sum: 1 },
      },
    },
  ]);

  const total = statusCounts.reduce((acc, s) => acc + s.count, 0);

  const summary = statusCounts.reduce(
    (acc, s) => {
      acc[s._id] = s.count;
      return acc;
    },
    { totalBookings: total }
  );

  res.json(summary);
};

// Guest Metrics API
// URL: GET /api/dashboard/guest-metrics
// Query Params: branchUUID, month, year
export const getGuestMetrics = async (req, res) => {
  const { branchUUID, month, year } = req.query;
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 1);

  const result = await Booking.aggregate([
    {
      $match: {
        branchUUID,
        createdAt: { $gte: startDate, $lt: endDate },
      },
    },
    {
      $group: {
        _id: null,
        totalAdults: { $sum: "$adult" },
        totalChildren: { $sum: "$child" },
        bookingCount: { $sum: 1 },
      },
    },
  ]);

  const data = result[0] || {
    totalAdults: 0,
    totalChildren: 0,
    bookingCount: 0,
  };

  const avgGroupSize = data.bookingCount
    ? Math.round((data.totalAdults + data.totalChildren) / data.bookingCount)
    : 0;

  res.json({
    totalAdults: data.totalAdults,
    totalChildren: data.totalChildren,
    avgGroupSize,
  });
};

// Payment Mode Split API
// URL: GET /api/dashboard/payment-mode
// Query Params: branchUUID, month, year
export const getPaymentModeSplit = async (req, res) => {
  const { branchUUID, month, year } = req.query;
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 1);

  const result = await PaymentHistory.aggregate([
    {
      $match: {
        branchUUID,
        status: "success",
        paymentDate: { $gte: startDate, $lt: endDate },
      },
    },
    {
      $group: {
        _id: "$isOnline",
        total: { $sum: "$paidAmount" },
      },
    },
  ]);

  const data = { online: 0, offline: 0 };
  result.forEach((r) => {
    if (r._id === true) data.online = r.total;
    else data.offline = r.total;
  });

  res.json(data);
};

// Upcoming Bookings API
// URL: GET /api/dashboard/upcoming-bookings
// Query Params: branchUUID
export const getUpcomingBookings = async (req, res) => {
  const { branchUUID } = req.query;

  const today = new Date();

  const bookings = await Booking.find({
    branchUUID,
    bookingDate: { $gte: today },
    bookingStatus: "confirmed",
  })
    .sort({ bookingDate: 1 })
    .limit(10)
    .select("name phone bookingDate adult child");

  res.json(bookings);
};

// Daily Revenue Breakdown API
// URL: GET /api/dashboard/daily-revenue
// Query Params: branchUUID, month, year
export const getDailyRevenue = async (req, res) => {
  const { branchUUID, month, year } = req.query;

  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 1);

  const result = await PaymentHistory.aggregate([
    {
      $match: {
        branchUUID,
        status: "success",
        paymentDate: { $gte: startDate, $lt: endDate },
      },
    },
    {
      $group: {
        _id: { $dayOfMonth: "$paymentDate" },
        total: { $sum: "$paidAmount" },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  res.json(result.map((r) => ({ day: r._id, revenue: r.total })));
};

export const getMonthlyBookings = async (req, res) => {
  try {
    const { branchUUID, year } = req.query;
    const role = req.user.role;

    // Validate role
    if (role !== "admin" && role !== "branch") {
      return res.status(403).json({ message: "Access denied" });
    }

    // Use current year if not provided
    const selectedYear = parseInt(year) || new Date().getFullYear();

    let matchStage = {
      bookingDate: { $ne: null },
    };

    if (role === "branch") {
      if (!branchUUID) {
        return res
          .status(400)
          .json({ message: "Branch ID is required for branch role" });
      }
      matchStage.branchUUID = branchUUID;
    }

    if (role === "admin" && branchUUID) {
      matchStage.branchUUID = branchUUID;
    }

    const bookings = await Booking.aggregate([
      {
        $addFields: {
          bookingYear: { $year: "$bookingDate" },
          bookingMonth: { $month: "$bookingDate" },
        },
      },
      {
        $match: {
          ...matchStage,
          bookingYear: selectedYear,
        },
      },
      {
        $group: {
          _id: {
            month: "$bookingMonth",
            status: "$bookingStatus",
          },
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: "$_id.month",
          statuses: {
            $push: {
              status: "$_id.status",
              count: "$count",
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          month: "$_id",
          data: {
            confirmed: {
              $sum: {
                $map: {
                  input: {
                    $filter: {
                      input: "$statuses",
                      as: "item",
                      cond: { $eq: ["$$item.status", "confirmed"] },
                    },
                  },
                  as: "s",
                  in: "$$s.count",
                },
              },
            },
            pending: {
              $sum: {
                $map: {
                  input: {
                    $filter: {
                      input: "$statuses",
                      as: "item",
                      cond: { $eq: ["$$item.status", "pending"] },
                    },
                  },
                  as: "s",
                  in: "$$s.count",
                },
              },
            },
            rejected: {
              $sum: {
                $map: {
                  input: {
                    $filter: {
                      input: "$statuses",
                      as: "item",
                      cond: { $eq: ["$$item.status", "rejected"] },
                    },
                  },
                  as: "s",
                  in: "$$s.count",
                },
              },
            },
            "transfer requested": {
              $sum: {
                $map: {
                  input: {
                    $filter: {
                      input: "$statuses",
                      as: "item",
                      cond: { $eq: ["$$item.status", "transfer requested"] },
                    },
                  },
                  as: "s",
                  in: "$$s.count",
                },
              },
            },
          },
        },
      },
      { $sort: { month: 1 } },
    ]);

    res.status(200).json({ data: bookings });
  } catch (err) {
    console.error("Error fetching monthly bookings:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const getMonthlyRevenue = async (req, res) => {
  try {
    const { branchUUID, year } = req.query;
    const role = req.user.role;

    // Allow only admin and branch roles
    if (role !== "admin" && role !== "branch") {
      return res.status(403).json({ message: "Access denied" });
    }

    const selectedYear = parseInt(year) || new Date().getFullYear();

    // Build match stage based on role and branch
    let matchStage = {};
    if (role === "branch" && branchUUID) {
      matchStage.branchUUID = branchUUID;
    }
    if (role === "admin" && branchUUID) {
      matchStage.branchUUID = branchUUID;
    }
    // Admin with no branchUUID => matchStage stays empty (all branches)

    const revenue = await PaymentHistory.aggregate([
      { $match: matchStage },

      // Lookup bookings
      {
        $lookup: {
          from: "bookings",
          localField: "bookingId",
          foreignField: "id", // using your custom ID field, not _id
          as: "bookingInfo",
        },
      },
      { $unwind: "$bookingInfo" },

      // Extract year and month, and filter by confirmed bookings + selected year
      {
        $addFields: {
          paymentYear: { $year: "$paymentDate" },
          paymentMonth: { $month: "$paymentDate" },
        },
      },
      {
        $match: {
          "bookingInfo.bookingStatus": "confirmed",
          paymentYear: selectedYear,
        },
      },

      // Group by month
      {
        $group: {
          _id: "$paymentMonth", // 1-based month number
          totalRevenue: { $sum: "$paidAmount" },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Format response: only month number and revenue, no year
    const formatted = revenue.map((item) => ({
      month: item._id, // 1–12
      revenue: item.totalRevenue,
    }));

    res.status(200).json({ data: formatted });
  } catch (err) {
    console.error("Error fetching monthly revenue:", err);
    res.status(500).json({ message: "Server error" });
  }
};
