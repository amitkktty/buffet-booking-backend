import { v4 as uuidv4 } from "uuid";
import PaymentHistory from "../models/paymentHistory.js";
import Booking from "../models/userBooking.js";
import User from "../models/userRegister.js";
import {
  sendVerificationCode,
  verifyCode,
} from "../services/verficationService.js";
import { smsTemplates } from "../utils/smsTemplates.js";
import { sendSMS } from "../utils/smsService.js";
import { sendMail } from "../utils/emailService.js";
import Branch from "../models/Branch.js";
import { convertTimeRangeTo12Hour } from "../utils/convertTimeto12HrFormat.js";
import emailTemplates from "../utils/emailTemplates.js";
import Slot from "../models/Slot.js";
import {
  emitSlotUpdateByDate,
  notifyAllAdmins,
  notifyBranchSockets,
  notifyUserSockets,
} from "../middleware/sockets.js";
import { formatToYMD } from "../utils/formatToYMD.js";
import path from "path";
import ejs from "ejs";
import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// partial booking
export const partialBooking = async (req, res) => {
  const { name, phone, email } = req.body;

  try {
    let user = await User.findOne({ phone });
    let branch = !user ? await Branch.findOne({ contact: phone }) : null;
    if (branch) {
      return res.status(400).json({
        message:
          "This phone number is already registered with a branch. User cannot use the same number.",
      });
    }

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
    user = new User({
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
    const user = await User.findOne({ phone });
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
    location,
    bookingPurpose,
    bookingDate,
    timeSlot,
    adult,
    child,
    otp,
    isOnline,
    userId,
    branchUUID,
  } = req.body;

  try {
    let branch = await Branch.findOne({ phone });
    if (branch) {
      return res.status(400).json({
        message:
          "This phone number is already registered with a branch. User cannot use the same number.",
      });
    }
    const booking = new Booking({
      name,
      phone,
      email,
      bookingPurpose,
      bookingDate,
      timeSlot,
      adult,
      child,
      location,
      userId,
      otp,
      isOnline,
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

  let pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const filter = {};
  let isFilterApplied = false;
  const isUniqueLead = true;

  if (isLead) {
    filter.isInfoCompleted = false;
  } else {
    filter.isInfoCompleted = true;
  }

  if (startDate && endDate) {
    const start = new Date(`${startDate} 00:00:00`);
    const end = new Date(`${endDate} 23:59:59`);
    if (isLead) {
      filter.bookDate = { $gte: start, $lte: end };
    } else {
      filter.bookingDate = { $gte: start, $lte: end };
    }
    isFilterApplied = true;
  }

  if (year) {
    const yearStart = new Date(`${year}-01-01 00:00:00`);
    const yearEnd = new Date(`${year}-12-31 23:59:59`);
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
      { id: { $regex: search, $options: "i" } },
      { userId: { $regex: search, $options: "i" } },
    ];
    isFilterApplied = true;
    pageNum = 1;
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
    filter.branchUUID = branchUUID;
  }

  try {
    const sortKey = isLead ? "bookDate" : "bookingDate";

    // ✅ Return only unique phone leads if isLead + isUniqueLead are true
    if (isLead && isUniqueLead) {
      const pipeline = [
        { $match: filter },
        { $sort: { [sortKey]: -1 } },
        {
          $group: {
            _id: "$phone",
            doc: { $first: "$$ROOT" },
          },
        },
        { $replaceRoot: { newRoot: "$doc" } },
      ];

      // ✅ Conditionally apply pagination
      if (limitNum > 0) {
        pipeline.push({ $skip: (pageNum - 1) * limitNum });
        pipeline.push({ $limit: limitNum });
      }

      const uniqueLeads = await Booking.aggregate(pipeline);

      const totalCount = await Booking.aggregate([
        { $match: filter },
        {
          $group: {
            _id: "$phone",
          },
        },
        { $count: "total" },
      ]);

      const totalBookings = totalCount[0]?.total || 0;

      res.status(200).json({
        message: "Unique leads fetched successfully",
        data: uniqueLeads,
        totalBookings,
        currentPage: pageNum,
        totalPages: Math.ceil(totalBookings / limitNum),
        isFilterApplied,
      });
      return; // Important to exit here
    }

    // 👇 Original logic (no changes)
    let query = Booking.find(filter).sort({ [sortKey]: -1 });

    if (limitNum > 0) {
      query = query.skip((pageNum - 1) * limitNum).limit(limitNum);
    }

    const bookings = await query.exec();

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

    const totalBookings = await Booking.countDocuments(filter);
    const dateField = isLead ? "$bookDate" : "$bookingDate";
    const minMax = await Booking.aggregate([
      {
        $group: {
          _id: null,
          minDate: { $min: dateField },
          maxDate: { $max: dateField },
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
      totalPages: limitNum > 0 ? Math.ceil(totalBookings / limitNum) : 1,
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

    // Payment history fetch
    const paymentHistories = await PaymentHistory.find({
      bookingId: booking.id,
    });

    // Combine booking with payment history
    const bookingWithPayment = {
      ...booking.toObject(),
      paymentHistories,
    };

    res.status(200).json({
      message: "Booking fetched successfully by ID",
      data: bookingWithPayment,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to get booking by ID",
      error: error.message,
    });
  }
};

// get all pending booking
export const getAllPendingBooking = async (req, res) => {
  const { branchUUID } = req.params;
  const filter = {
    isInfoCompleted: true,
    bookingStatus: "pending",
    branchUUID,
  };

  try {
    const pendingBooking = await Booking.find(filter);
    const bookingPaymentData = await Promise.all(
      pendingBooking.map(async (booking) => {
        const paymentHistory = await PaymentHistory.find({
          bookingId: booking.id,
        })
          .sort({ paymentDate: -1 }) // Sort by the most recent payment date
          .limit(1); // Only get the latest one

        return {
          ...booking.toObject(),
          paymentHistory: paymentHistory.length > 0 ? paymentHistory[0] : null, // Return the latest payment history or null if none
        };
      })
    );

    // if(!pendingBooking || pendingBooking.length === 0)
    // {
    //   return res.status(404).json({message: "Pending Booking Not found"});
    // }
    res.status(200).json({
      message: "All pending Booking fetched successfully",
      data: bookingPaymentData,
    });
  } catch (error) {
    res.status(500).json({
      message: "unable to fetched pending booking",
      error: error.message,
    });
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
    const {
      bookingStatus = "",
      transferBranchId = "",
      transferSlotId = "",
      remark = "",
    } = req.body || {};
    let slotTimes = "";
    const booking = await Booking.findOne({ id });
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }
    if (transferSlotId) {
      const branchSlot = await Slot.findOne({ slotUUID: transferSlotId });
      slotTimes = branchSlot.slotTime;
    }

    const slot = await Slot.findOne({
      slotUUID:
        bookingStatus === "transfer requested"
          ? transferSlotId
          : booking.slotUUID,
    });

    if (!slot) {
      return res.status(404).json({ message: "Slot not found" });
    }

    const totalGuests = booking.adult + booking.child;

    const availableOnline = slot.availableTables - slot.totalOnlineBookings;
    const availableOffline =
      slot.totalTables - (slot.totalOnlineBookings + slot.totalOfflineBookings);

    if (bookingStatus !== "rejected") {
      if (booking.isOnline) {
        if (availableOnline < totalGuests) {
          return res.status(400).json({
            message: `Only ${availableOnline} online tables available, but ${totalGuests} requested.`,
          });
        }
      } else {
        if (availableOffline < totalGuests) {
          return res.status(400).json({
            message: `Only ${availableOffline} tables available for offline booking, but ${totalGuests} requested.`,
          });
        }
      }
    }

    // Validate remark for specific actions
    if (
      (bookingStatus === "transfer requested" ||
        bookingStatus === "rejected") &&
      !remark.trim()
    ) {
      return res.status(400).json({
        message: `Remark is required when booking is ${bookingStatus}`,
      });
    }

    if (bookingStatus === "transfer requested") {
      if (transferBranchId) {
        booking.transferBranchId = booking.branchUUID;
        booking.branchUUID = transferBranchId;
        booking.remark = remark;
        booking.bookingStatus = "transfer requested";

        if (transferSlotId) {
          const prev = booking.slotUUID;
          booking.timeSlot = slotTimes;
          booking.transferSlotId = prev;
          booking.slotUUID = transferSlotId;

          const prevSlot = await Slot.findOne({ slotUUID: prev });
          if (prevSlot && booking.bookingStatus === "confirmed") {
            if (booking.isOnline) {
              prevSlot.totalOnlineBookings -= totalGuests;
            } else {
              prevSlot.totalOfflineBookings -= totalGuests;
            }
            await prevSlot.save();
            emitSlotUpdateByDate(
              booking.branchUUID,
              formatToYMD(booking.bookingDate),
              prevSlot
            );
          }
        }
      }
    } else if (bookingStatus === "rejected") {
      booking.bookingStatus = "rejected";
      booking.remark = remark;
      if (booking.bookingStatus === "confirmed") {
        if (booking.isOnline) {
          slot.totalOnlineBookings -= totalGuests;
        } else {
          slot.totalOfflineBookings -= totalGuests;
        }
      }
    } else {
      booking.bookingStatus = "confirmed";

      if (transferSlotId) {
        const prev = booking.slotUUID;
        booking.timeSlot = slotTimes;
        booking.transferSlotId = prev;
        booking.slotUUID = transferSlotId;

        const prevSlot = await Slot.findOne({ slotUUID: prev });
        if (prevSlot && booking.bookingStatus === "confirmed") {
          if (booking.isOnline) {
            prevSlot.totalOnlineBookings -= totalGuests;
          } else {
            prevSlot.totalOfflineBookings -= totalGuests;
          }
          await prevSlot.save();
          emitSlotUpdateByDate(
            booking.branchUUID,
            formatToYMD(booking.bookingDate),
            prevSlot
          );
        }

        if (slot) {
          if (booking.isOnline && availableOnline >= totalGuests) {
            slot.totalOnlineBookings += totalGuests;
          }
          if (!booking.isOnline && availableOffline >= totalGuests) {
            slot.totalOfflineBookings += totalGuests;
          }
        }
      } else {
        if (slot) {
          if (booking.isOnline && availableOnline >= totalGuests) {
            slot.totalOnlineBookings += totalGuests;
          }
          if (!booking.isOnline && availableOffline >= totalGuests) {
            slot.totalOfflineBookings += totalGuests;
          }
        }
      }
    }

    await booking.save();
    await slot.save();
    emitSlotUpdateByDate(
      booking.branchUUID,
      formatToYMD(booking.bookingDate),
      slot
    );

    const paymentHistories = await PaymentHistory.find({
      bookingId: booking.id,
    });

    const bookingWithPayment = {
      ...booking.toObject(),
      paymentHistories,
    };

    // Bhanwi SMS and Mail starts
    const branch = await Branch.findOne({ branchUUID: booking.branchUUID });
    if (!branch) {
      throw new Error("Branch not found");
    }

    const formattedTimeSlot = convertTimeRangeTo12Hour(booking.timeSlot);

    // try {
    //   const smsMessage = smsTemplates.bookingConfirmation(
    //     branch.name,
    //     booking.adult + (booking.child || 0),
    //     new Date(booking.bookingDate).toLocaleDateString("en-GB"),
    //     formattedTimeSlot,
    //     branch.contact
    //   );
    //   const smsResult = await sendSMS(booking.phone, smsMessage, true);
    //   if (smsResult === false) {
    //     console.error(`SMS sending failed for booking ${booking.id}`);
    //   } else {
    //     console.log(`SMS sent successfully for booking ${booking.id}`);
    //   }
    // } catch (smsError) {
    //   console.error(
    //     `Error in SMS sending process for booking ${booking.id}:`,
    //     smsError.message
    //   );
    // }

    // if (booking.email) {
    //   try {
    //     const emailContent = emailTemplates.bookingConfirmation(
    //       booking.name,
    //       booking.id,
    //       branch.name,
    //       new Date(booking.bookingDate).toLocaleDateString(),
    //       formattedTimeSlot
    //     );
    //     await sendMail(
    //       booking.email,
    //       emailContent.subject,
    //       emailContent.text,
    //       emailContent.html,
    //       true
    //     );
    //     console.log(`Email sent successfully to ${booking.email}`);
    //   } catch (emailError) {
    //     console.error(
    //       `Failed to send email to ${booking.email}:`,
    //       emailError.message
    //     );
    //   }
    // }

    // if (booking.email) {
    //   try {
    //     const templatePath = path.join(__dirname, "../views/emails/bookingConfirmation.ejs");

    //     const htmlContent = await ejs.renderFile(templatePath, {
    //       sitename: "Shantilal’s Foods",
    //       fullLogo: "https://booking.shantilalsfoods.com/logo.png", // Replace if different
    //       name: booking.name,
    //       bookingId: booking.id,
    //       branchName: branch.name,
    //       bookingDate: new Date(booking.bookingDate).toLocaleDateString(),
    //       timeSlot: convertTimeRangeTo12Hour(booking.timeSlot),
    //     });

    //     await sendMail(
    //       booking.email,
    //       `Booking Confirmation - ${booking.id}`,
    //       `Hi ${booking.name}, your booking is confirmed.`,
    //       htmlContent,
    //       true // Log this in your EmailLog
    //     );

    //     console.log(`Booking confirmation email sent to ${booking.email}`);
    //   } catch (emailError) {
    //     console.error(`Failed to send booking email:`, emailError.message);
    //   }
    // }
    if (booking.bookingStatus === "confirmed" && booking.phone) {
      try {
        const smsMessage = smsTemplates.bookingConfirmation(
          branch.name,
          booking.adult + (booking.child || 0),
          new Date(booking.bookingDate).toLocaleDateString("en-GB"),
          formattedTimeSlot,
          branch.contact
        );
        const smsResult = await sendSMS(booking.phone, smsMessage, true);
        if (smsResult === false) {
          console.error(`SMS sending failed for booking ${booking.id}`);
        } else {
          console.log(`SMS sent successfully for booking ${booking.id}`);
        }
      } catch (smsError) {
        console.error(
          `Error in SMS sending process for booking ${booking.id}:`,
          smsError.message
        );
      }
    }

    const isSlotOnlyChange = transferSlotId && !transferBranchId;

    if (booking.email) {
      try {
        const templatePath = path.join(__dirname, "../views/emails");
        let templateFile = "";
        let subject = "";
        let text = "";
        const emailData = {
          sitename: "Shantilal’s Foods",
          fullLogo: "https://booking.shantilalsfoods.com/logo.png",
          name: booking.name,
          bookingId: booking.id,
          branchName: branch.name,
          bookingDate: new Date(booking.bookingDate).toLocaleDateString(
            "en-GB"
          ),
          timeSlot: formattedTimeSlot,
        };

        if (bookingStatus === "rejected") {
          templateFile = "bookingRejected.ejs";
          subject = `Booking Rejected - ${booking.id}`;
          text = `Hi ${booking.name}, your booking has been rejected.`;
          emailData.remark = remark;
        } else if (bookingStatus === "transfer requested") {
          templateFile = "bookingTransferRequested.ejs";
          subject = `Booking Transfer Requested - ${booking.id}`;
          text = `Hi ${booking.name}, your booking transfer has been requested.`;
          const oldBranch = await Branch.findOne({
            branchUUID: booking.transferBranchId,
          });
          emailData.oldBranchName = oldBranch
            ? oldBranch.name
            : "Previous Branch";
          emailData.newBranchName = branch.name;
          emailData.oldTimeSlot = convertTimeRangeTo12Hour(slotTimes);
          emailData.newTimeSlot = formattedTimeSlot;
          emailData.remark = remark;
        } else if (isSlotOnlyChange) {
          templateFile = "slotUpdated.ejs";
          subject = `Time Slot Updated - ${booking.id}`;
          text = `Hi ${booking.name}, your time slot has been updated.`;
          emailData.oldTimeSlot = convertTimeRangeTo12Hour(slotTimes);
          emailData.newTimeSlot = formattedTimeSlot;
        } else {
          templateFile = "bookingConfirmation.ejs";
          subject = `Booking Confirmation - ${booking.id}`;
          text = `Hi ${booking.name}, your booking is confirmed.`;
        }

        const htmlContent = await ejs.renderFile(
          path.join(templatePath, templateFile),
          emailData
        );

        await sendMail(booking.email, subject, text, htmlContent, true);
      } catch (err) {
        console.error("Email send failed:", err.message);
      }
    }

    // Bhanwi SMS and Mail ends
    const notification = {
      message: `Booking ${booking.id} has been updated.`,
      data: {
        booking,
        paymentHistory:
          paymentHistories.length > 0 ? paymentHistories[0] : null,
      },
    };

    const removeBookingID = {
      message: `Booking ${booking.id} has been ${booking.bookingStatus}.`,
      data: booking.id,
    };
    notifyUserSockets(booking.userId, "bookingUpdated", notification);

    if (bookingStatus === "transfer requested") {
      notifyBranchSockets(booking.branchUUID, "transferRequest", notification);
    } else {
      notifyBranchSockets(booking.branchUUID, "removeBooking", removeBookingID);
      notifyAllAdmins("removeNotificationAdmin", removeBookingID);
    }

    res.status(200).json({
      message:
        bookingStatus === "rejected"
          ? `Booking Rejected. Reason: ${remark}`
          : bookingStatus === "transfer requested"
          ? `Booking Transfer Requested to ${transferBranchId}. Reason: ${remark}`
          : "Booking Confirmed",
      updatedBooking: {
        id: booking.id,
        status: booking.bookingStatus,
        branchUUID: booking.branchUUID,
        slotUUID: booking.slotUUID,
        transferBranchId: booking.transferBranchId || null,
        transferSlotId: booking.transferSlotId || null,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Booking Confirmation Failed", error: error.message });
  }
};

// Payments
export const createPayment = async (req, res) => {
  const { bookingId } = req.params;
  const {
    userId,
    branchUUID,
    amount,
    paidAmount,
    slotUUID,
    onlySavePayment = false,
  } = req.body;

  try {
    if (!userId || !branchUUID || !amount || !paidAmount) {
      return res.status(404).json({ message: "All fields are required" });
    }
    const paymentDetails = new PaymentHistory({
      userId,
      branchUUID,
      amount,
      paidAmount,
      bookingId,
      isOnline: false,
    });

    const booking = await Booking.findOne({ id: bookingId });
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }
    await paymentDetails.save();
    // Always push payment ID to booking
    booking.payments.push(paymentDetails.id);

    if (!onlySavePayment) {
      const slot = await Slot.findOne({ slotUUID });
      if (!slot) {
        return res.status(404).json({ message: "Slot not found" });
      }

      // Update offline booking count
      slot.totalOfflineBookings =
        slot.totalOfflineBookings + booking.adult + booking.child;

      // Validate table availability
      if (
        slot.totalTables <
        slot.totalOfflineBookings + slot.totalOnlineBookings
      ) {
        return res.status(404).json({ message: "Table Not available" });
      }

      // Update booking info
      booking.isInfoCompleted = true;
      booking.isOnline = false;
      booking.bookingStatus = "confirmed";

      await slot.save();
      emitSlotUpdateByDate(
        booking.branchUUID,
        formatToYMD(booking.bookingDate),
        slot
      );
    }

    if (!onlySavePayment) {
      try {
        const branch = await Branch.findOne({ branchUUID: booking.branchUUID });
        if (!branch) throw new Error("Branch not found");

        const formattedTimeSlot = convertTimeRangeTo12Hour(booking.timeSlot);
        const totalGuests = booking.adult + (booking.child || 0);

        const smsMessage = smsTemplates.bookingConfirmation(
          branch.name,
          totalGuests,
          new Date(booking.bookingDate).toLocaleDateString("en-GB"),
          formattedTimeSlot,
          branch.contact
        );

        const smsResult = await sendSMS(booking.phone, smsMessage, true);
        if (!smsResult) {
          console.error(` SMS sending failed for booking ${booking.id}`);
        } else {
          console.log(` SMS sent to ${booking.phone}`);
        }
      } catch (smsError) {
        console.error(
          ` Error sending SMS for booking ${booking.id}:`,
          smsError.message
        );
      }
    }

    // ✅ Email logic goes here

    // if (booking.email) {
    //   console.log("📧 booking.email inside payment:", booking.email);
    //   console.log("⏰ booking.timeSlot:", booking.timeSlot);
    //   console.log("📅 bookingDate:", booking.bookingDate);
    //   console.log("🧾 booking.branchUUID:", booking.branchUUID);
    //   try {
    //     const branch = await Branch.findOne({ branchUUID: booking.branchUUID });
    //     if (!branch) throw new Error("Branch not found");

    //     const templatePath = path.join(__dirname, "../views/emails");
    //     const templateFile = "bookingConfirmation.ejs";
    //     const subject = `Booking Confirmation - ${booking.id}`;
    //     const text = `Hi ${booking.name}, your booking is confirmed.`;
    //     const formattedTimeSlot = convertTimeRangeTo12Hour(booking.timeSlot);

    //     const emailData = {
    //       sitename: "Shantilal’s Foods",
    //       fullLogo: "https://booking.shantilalsfoods.com/logo.png",
    //       name: booking.name,
    //       bookingId: booking.id,
    //       branchName: branch.name,
    //       bookingDate: new Date(booking.bookingDate).toLocaleDateString(),
    //       timeSlot: formattedTimeSlot,
    //     };

    //     const htmlContent = await ejs.renderFile(
    //       path.join(templatePath, templateFile),
    //       emailData
    //     );

    //     await sendMail(booking.email, subject, text, htmlContent, true);
    //     console.log(`Booking confirmation email sent to ${booking.email}`);
    //   } catch (err) {
    //     console.error("Failed to send booking confirmation email:", err);
    //   }
    // }

    if (booking.email) {
      try {
        const branch = await Branch.findOne({ branchUUID: booking.branchUUID });
        if (!branch) throw new Error("Branch not found");

        const templatePath = path.join(__dirname, "../views/emails");
        const formattedTimeSlot = convertTimeRangeTo12Hour(booking.timeSlot);
        const dueAmount = amount - paidAmount;

        const commonEmailData = {
          sitename: "Shantilal’s Foods",
          fullLogo: "https://booking.shantilalsfoods.com/logo.png",
          name: booking.name,
          bookingId: booking.id,
          branchName: branch.name,
          bookingDate: new Date(booking.bookingDate).toLocaleDateString(
            "en-GB"
          ),
          timeSlot: formattedTimeSlot,
          amount,
          paidAmount,
          dueAmount,
          txnId: null, // since it's offline
        };

        // Case 1: Fresh offline booking being confirmed now
        if (!onlySavePayment) {
          // 1️⃣ Send booking confirmation email
          const bookingHtml = await ejs.renderFile(
            path.join(templatePath, "bookingConfirmation.ejs"),
            commonEmailData
          );
          await sendMail(
            booking.email,
            `Booking Confirmation - ${booking.id}`,
            `Hi ${booking.name}, your booking is confirmed.`,
            bookingHtml,
            true
          );
          console.log(`📩 Booking confirmation email sent to ${booking.email}`);

          // 2️⃣ Send payment confirmation email
          const paymentHtml = await ejs.renderFile(
            path.join(templatePath, "paymentConfirmation.ejs"),
            commonEmailData
          );
          await sendMail(
            booking.email,
            `Payment Confirmation - ${booking.id}`,
            `Hi ${booking.name}, your payment has been received.`,
            paymentHtml,
            true
          );
          console.log(`💰 Payment confirmation email sent to ${booking.email}`);
        } else {
          // Case 2: Due payment being made now
          const paymentHtml = await ejs.renderFile(
            path.join(templatePath, "paymentConfirmation.ejs"),
            commonEmailData
          );
          await sendMail(
            booking.email,
            `Payment Confirmation - ${booking.id}`,
            `Hi ${booking.name}, your payment has been received.`,
            paymentHtml,
            true
          );
          console.log(
            `💰 Payment confirmation email sent (due clearance) to ${booking.email}`
          );
        }
      } catch (err) {
        console.error("📧 Failed to send email:", err.message);
      }
    }

    await booking.save();
    res.status(201).json({
      success: true,
      message: "Payment successful",
      // data: { paymentDetails, booking },
      paymentHistoryId: paymentDetails,
      booking,
    });
  } catch (error) {
    res.status(500).json({ message: "Payment failed", error: error.message });
  }
};

// for offline payement (We have multiple payment)
export const addDuePaymentByBookingId = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { paidAmount, txnId = null, isOnline = false } = req.body;

    if (!bookingId || !paidAmount) {
      return res.status(400).json({
        success: false,
        message: "Booking ID and paidAmount are required",
      });
    }
    // Get the most recent payment by bookingId
    const latestPayment = await PaymentHistory.findOne({ bookingId }).sort({
      paymentDate: -1,
    });

    if (!latestPayment) {
      return res.status(404).json({
        success: false,
        message: "No previous payment found for this booking ID",
      });
    }

    const {
      userId,
      branchUUID,
      amount: totalAmount,
      dueAmount: lastDueAmount,
    } = latestPayment;

    const newDueAmount = Math.max(
      (lastDueAmount ?? totalAmount) - Number(paidAmount),
      0
    );
    const status = newDueAmount === 0 ? "success" : "failed";
    if (newDueAmount <= 0) {
      return res.status(404).json({
        success: true,
        message: "Due Amount Not Available in this booking",
        payment: latestPayment,
      });
    }
    const newPayment = new PaymentHistory({
      bookingId,
      userId,
      branchUUID,
      amount: totalAmount,
      paidAmount: totalAmount - newDueAmount,
      txnId,
      isOnline,
      status,
    });

    await newPayment.save();

    res.status(201).json({
      success: true,
      message: "Due payment added based on last record",
      payment: newPayment,
    });
  } catch (err) {
    console.error("Error adding due payment:", err);
    res.status(500).json({
      success: false,
      message: "Server error while adding due payment",
      error: err.message,
    });
  }
};

export const getBookingswithDueAmounts = async (req, res) => {
  try {
    const { branchUUID, page = 1, limit = 10, search = "" } = req.query;
    const { role, id: requesterId } = req.user;

    let pageNum = parseInt(page);
    const pageLimit = parseInt(limit);

    const dataStages = [];

    if (pageLimit > 0) {
      dataStages.push({ $skip: (pageNum - 1) * pageLimit });
      dataStages.push({ $limit: pageLimit });
    }

    // Match due amounts only
    const matchStage = { dueAmount: { $gt: 0 } };

    // Booking-based filters
    const bookingFilters = {};

    if (role === "admin") {
      if (branchUUID) bookingFilters.branchUUID = branchUUID;
    } else if (role === "branch") {
      bookingFilters.branchUUID = requesterId;
    } else if (role === "user") {
      bookingFilters.userId = requesterId;
    } else {
      return res
        .status(403)
        .json({ success: false, message: "Unauthorized role" });
    }

    const bookingMatchStage = Object.keys(bookingFilters).length
      ? {
          $match: Object.fromEntries(
            Object.entries(bookingFilters).map(([key, value]) => [
              `booking.${key}`,
              value,
            ])
          ),
        }
      : null;

    // Optional search on name or phone
    const searchRegex = search.trim()
      ? {
          $or: [
            { "booking.name": { $regex: search, $options: "i" } },
            { "booking.phone": { $regex: search, $options: "i" } },
            { "booking.email": { $regex: search, $options: "i" } },
            { "booking.userId": { $regex: search, $options: "i" } },
            { "booking.id": { $regex: search, $options: "i" } },
          ],
        }
      : {};

    // Full aggregation pipeline
    const pipeline = [
      // Step 1: Sort to prepare for picking the last payment
      { $sort: { paymentDate: -1 } },

      // Step 2: Group by bookingId to get the last payment
      {
        $group: {
          _id: "$bookingId",
          latestPayment: { $first: "$$ROOT" },
        },
      },

      // Step 3: Filter only if dueAmount > 0
      {
        $match: {
          "latestPayment.dueAmount": { $gt: 0 },
        },
      },

      // Step 4: Lookup booking details
      {
        $lookup: {
          from: "bookings",
          localField: "_id",
          foreignField: "id",
          as: "booking",
        },
      },
      { $unwind: "$booking" },

      // Step 5: Optional match booking filters based on role
      {
        $match: {
          "booking.bookingStatus": { $ne: "rejected" },
          ...(bookingMatchStage ? bookingMatchStage.$match : {}),
          ...searchRegex,
        },
      },

      // Step 6: Lookup all payments (if needed)
      {
        $lookup: {
          from: "paymenthistories",
          localField: "_id",
          foreignField: "bookingId",
          as: "allPayments",
        },
      },

      // Step 7: Shape the final data
      {
        $project: {
          _id: 0,
          bookingId: "$_id",
          amount: "$latestPayment.amount",
          paidAmount: "$latestPayment.paidAmount",
          dueAmount: "$latestPayment.dueAmount",
          status: "$latestPayment.status",
          paymentDate: "$latestPayment.paymentDate",
          booking: {
            id: "$booking.id",
            name: "$booking.name",
            phone: "$booking.phone",
            userId: "$booking.userId",
            branchUUID: "$booking.branchUUID",
            bookingDate: "$booking.bookingDate",
            bookingStatus: "$booking.bookingStatus",
            location: "$booking.location",
            bookingPurpose: "$booking.bookingPurpose",
            adult: "$booking.adult",
            child: "$booking.child",
            isOnline: "$booking.isOnline",
          },
          allPayments: 1,
        },
      },

      // Step 8: Sort again by recent payment
      { $sort: { paymentDate: -1 } },

      // Step 9: Pagination using $facet
      {
        $facet: {
          metadata: [{ $count: "total" }],
          data: dataStages,
        },
      },
      {
        $addFields: {
          totalItems: {
            $ifNull: [{ $arrayElemAt: ["$metadata.total", 0] }, 0],
          },
        },
      },
    ];

    const result = await PaymentHistory.aggregate(pipeline);

    const paginatedResults = result[0]?.data || [];
    const totalItems = result[0]?.totalItems || 0;

    return res.status(200).json({
      success: true,
      count: paginatedResults.length,
      totalItems,
      currentPage: pageNum,
      totalPages: Math.ceil(totalItems / pageLimit),
      data: paginatedResults,
    });
  } catch (error) {
    console.error(" Error fetching due bookings:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// GET /api/bookings/transferred
export const getTransferredBookings = async (req, res) => {
  const user = req.user;

  try {
    const {
      search,
      bookingStatus,
      year,
      startDate,
      endDate,
      limit = 20,
      page = 1,
      bookingMode,
      branchUUID,
    } = req.query;

    const filter = {
      transferBranchId: { $ne: "" }, // Only transferred bookings
    };

    // Branch user restriction
    if (user.role !== "admin") {
      if (!user.id) {
        return res.status(400).json({
          message: "Branch UUID is required for branch users.",
        });
      }
      filter.transferBranchId = user.id;
    }

    // Allow admin to filter by transferBranchId (branchUUID)
    if (user.role === "admin" && branchUUID) {
      filter.transferBranchId = branchUUID;
    }

    // Booking status filter
    if (bookingStatus) {
      filter.bookingStatus = bookingStatus;
    }

    // Booking mode filter
    if (bookingMode === "online") {
      filter.isOnline = true;
    } else if (bookingMode === "offline") {
      filter.isOnline = false;
    }

    // Date filters
    if (startDate && endDate) {
      const from = new Date(`${startDate}T00:00:00.000Z`);
      const to = new Date(`${endDate}T23:59:59.999Z`);
      filter.bookingDate = { $gte: from, $lte: to };
    } else if (year) {
      const y = parseInt(year);
      if (!isNaN(y)) {
        const from = new Date(`${y}-01-01T00:00:00.000Z`);
        const to = new Date(`${y}-12-31T23:59:59.999Z`);
        filter.bookingDate = { $gte: from, $lte: to };
      }
    }

    // Text search
    if (search) {
      const regex = new RegExp(search, "i");
      filter.$or = [
        { name: regex },
        { phone: regex },
        { email: regex },
        { id: regex },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const limitNum = parseInt(limit);

    // Total (unfiltered) transferred bookings
    const totalCount = await Booking.countDocuments({
      transferBranchId: { $ne: "" },
      ...(user.role !== "admin" && { transferBranchId: user.id }),
    });

    // Filtered count
    const filteredCount = await Booking.countDocuments(filter);

    // Fetch bookings
    const transferredBookings = await Booking.find(filter)
      .sort({ bookingDate: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean();

    // Get involved branches
    const involvedBranchUUIDs = [
      ...new Set([
        ...transferredBookings.map((b) => b.transferBranchId),
        ...transferredBookings.map((b) => b.branchUUID),
      ]),
    ];

    const involvedBranches = await Branch.find({
      branchUUID: { $in: involvedBranchUUIDs },
    }).lean();

    const branchMap = {};
    involvedBranches.forEach((branch) => {
      branchMap[branch.branchUUID] = branch.name;
    });

    const results = transferredBookings.map((booking) => ({
      bookingId: booking.id,
      customerName: booking.name,
      phone: booking.phone,
      email: booking.email,
      fromBranchUUID: booking.transferBranchId,
      fromBranchName: branchMap[booking.transferBranchId] || "Unknown",
      toBranchUUID: booking.branchUUID,
      toBranchName: branchMap[booking.branchUUID] || "Unknown",
      bookingStatus: booking.bookingStatus,
      transferRemark: booking.remark,
      bookingDate: booking.bookingDate,
      timeSlot: booking.timeSlot,
      isOnline: booking.isOnline,
    }));

    res.status(200).json({
      status: "success",
      message: "Transferred bookings fetched successfully",
      data: results,
      pagination: {
        total: totalCount,
        filtered: filteredCount,
        page: parseInt(page),
        limit: limitNum,
        totalPages: Math.ceil(filteredCount / limitNum),
      },
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Failed to fetch transferred bookings",
      error: error.message,
    });
  }
};



