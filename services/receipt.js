import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";
import Booking from "../models/userBooking.js";
import PaymentHistory from "../models/paymentHistory.js";

const formatCurrency = (amount) => `₹${Number(amount).toFixed(2)}`;

const generateReceiptHandler = async ({ bookingId }) => {
  try {
    const booking = await Booking.findOne({ id: bookingId });
    if (!booking) return { success: false, status: 404, message: "Booking not found" };

    if (booking.bookingStatus !== "confirmed") {
      return { success: false, status: 400, message: "Booking is not confirmed" };
    }

    const payments = await PaymentHistory.find({ bookingId, status: "success" });
    const totalPaid = payments.reduce((sum, p) => sum + p.paidAmount, 0);
    const totalDue = payments.reduce((sum, p) => sum + (p.dueAmount || 0), 0);
    const totalAmount = totalPaid + totalDue;

    const receipt = {
      receiptId: `RCPT-${bookingId}`,
      bookingId: booking.id,
      name: booking.name,
      phone: booking.phone,
      email: booking.email || "N/A",
      bookingDate: new Date(booking.bookingDate).toLocaleDateString(),
      bookingTime: booking.timeSlot,
      location: booking.location || "N/A",
      purpose: booking.bookingPurpose || "N/A",
      adults: booking.adult,
      children: booking.child,
      totalAmount,
      paidAmount: totalPaid,
      dueAmount: totalDue,
      paymentMode: booking.isOnline ? "Online" : "Offline",
      branch: booking.branchUUID,
      generatedAt: new Date().toLocaleString(),
    };

    const folder = path.resolve("./receipts");
    if (!fs.existsSync(folder)) fs.mkdirSync(folder);

    const filePath = path.join(folder, `Receipt-${bookingId}.pdf`);
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    doc.pipe(fs.createWriteStream(filePath));

    // Title
    doc.fontSize(22).fillColor("#000").text("Booking Receipt", { align: "center" });
    doc.moveDown(1);
    doc.fontSize(12).fillColor("#444").text(`Receipt ID: ${receipt.receiptId}`, { align: "center" });
    doc.text(`Generated On: ${receipt.generatedAt}`, { align: "center" });

    // Divider
    doc.moveDown(0.5);
    doc.moveTo(100, doc.y).lineTo(500, doc.y).stroke();

    // Booking Info
    doc.moveDown(1);
    doc.fontSize(14).fillColor("#000").text("Booking Details", { align: "center", underline: true });
    doc.moveDown(0.5);
    doc.fontSize(12).fillColor("#333");
    const bookingLines = [
      `Booking ID: ${receipt.bookingId}`,
      `Name: ${receipt.name}`,
      `Phone: ${receipt.phone}`,
      `Email: ${receipt.email}`,
      `Date & Time: ${receipt.bookingDate}, ${receipt.bookingTime}`,
      `Branch: ${receipt.branch}`,
      `Location: ${receipt.location}`,
      `Purpose: ${receipt.purpose}`,
      `Guests: ${receipt.adults} Adults, ${receipt.children} Children`,
    ];
    bookingLines.forEach((line) => doc.text(line, { align: "center" }));

    // Payment Info
    doc.moveDown(1);
    doc.fontSize(14).fillColor("#000").text("Payment Summary", { align: "center", underline: true });
    doc.moveDown(0.5);
    doc.fontSize(12);
    const paymentLines = [
      `Total Amount: ${formatCurrency(receipt.totalAmount)}`,
      `Paid Amount: ${formatCurrency(receipt.paidAmount)}`,
      `Due Amount: ${formatCurrency(receipt.dueAmount)}`,
      `Payment Mode: ${receipt.paymentMode}`,
    ];
    paymentLines.forEach((line) => doc.text(line, { align: "center" }));

    // Footer
    doc.moveDown(2);
    doc.fontSize(10).fillColor("gray").text("Thank you for booking with us!", { align: "center" });

    doc.end();

    return {
      success: true,
      status: 200,
      message: "Receipt generated successfully",
      receipt,
      downloadUrl: `/api/receipt/download/${bookingId}`,
    };
  } catch (err) {
    console.error("Receipt generation failed:", err);
    return { success: false, status: 500, message: "Internal Server Error" };
  }
};

export default generateReceiptHandler;
